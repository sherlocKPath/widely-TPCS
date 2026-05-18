using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class SyncJobService : ISyncJobService
{
    private const string PendingMatStatus    = "PENDING_MAT";
    private const string MatIssuedStatus     = "MAT_ISSUED";
    private const string InProductionStatus  = "IN_PRODUCTION";
    private const string CompletedStatus     = "COMPLETED";
    private const string FinishedFlag        = "1";

    private readonly IUnitOfWork _unitOfWork;
    private readonly ThepvimolDbContext _thepvimolDb;

    public SyncJobService(IUnitOfWork unitOfWork, ThepvimolDbContext thepvimolDb)
    {
        _unitOfWork = unitOfWork;
        _thepvimolDb = thepvimolDb;
    }

    public async Task<SyncJobResultDto> SyncAsync()
    {
        var result = new SyncJobResultDto();

        // 1. ดึง VwOrder ทั้งหมดจาก remote server (thepvimol)
        var vwOrders = await _thepvimolDb.VwOrders
            .ToListAsync();

        // 2. ดึง job_order ทั้งหมด → Dictionary by JobNo
        var existingJobs = await _unitOfWork.Repository<JobOrder>().Query()
            .ToDictionaryAsync(j => j.JobNo, j => j);

        // 3. ดึง vw_product จาก remote server → Dictionary by ProductCode (สำหรับ ProductName)
        var productLookup = await _thepvimolDb.VwProducts
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        var jobOrderRepo = _unitOfWork.Repository<JobOrder>();

        // 4. หา job ที่กำลังจะถูก downgrade (COMPLETED → finish_flag=0) แล้ว preload
        //    production/material จาก DB ครั้งเดียว เพื่อหลีกเลี่ยง N+1 ตอน derive สถานะ
        var downgradeCandidateIds = vwOrders
            .Where(vw =>
                existingJobs.TryGetValue(vw.JobNo, out var j)
                && j.JobStatus == CompletedStatus
                && vw.FinishFlag != FinishedFlag)
            .Select(vw => existingJobs[vw.JobNo].Id)
            .ToList();

        HashSet<Guid> jobsWithProduction = new();
        HashSet<Guid> jobsWithMaterial   = new();
        if (downgradeCandidateIds.Count > 0)
        {
            jobsWithProduction = (await _unitOfWork.Repository<ProductionOrder>().Query()
                .Where(p => p.JobOrderId != null && downgradeCandidateIds.Contains(p.JobOrderId.Value))
                .Select(p => p.JobOrderId!.Value)
                .Distinct()
                .ToListAsync()).ToHashSet();

            jobsWithMaterial = (await _unitOfWork.Repository<MaterialRequisition>().Query()
                .Where(m => downgradeCandidateIds.Contains(m.JobOrderId))
                .Select(m => m.JobOrderId)
                .Distinct()
                .ToListAsync()).ToHashSet();
        }

        await using var transaction = await _unitOfWork.BeginTransactionAsync();

        foreach (var vw in vwOrders)
        {
            // แปลง type ให้ตรงกับ JobOrder (decimal, DateOnly)
            var vwOrderQty = (decimal)(vw.OrderQty ?? 0);
            var vwOrderDate = vw.OrderDate.HasValue
                ? DateOnly.FromDateTime(vw.OrderDate.Value)
                : DateOnly.FromDateTime(DateTime.UtcNow);
            var isFinished = vw.FinishFlag == FinishedFlag;

            if (existingJobs.TryGetValue(vw.JobNo, out var existing))
            {
                // UPDATE: field จาก ERP + sync JobStatus ตาม finish_flag (ไม่แตะ IsCancelled, Remark)
                bool changed = false;

                if (existing.OrderQty != vwOrderQty)
                {
                    existing.OrderQty = vwOrderQty;
                    changed = true;
                }

                if (existing.OrderDate != vwOrderDate)
                {
                    existing.OrderDate = vwOrderDate;
                    changed = true;
                }

                if (existing.JobId != (uint)vw.Id)
                {
                    existing.JobId = (uint)vw.Id;
                    changed = true;
                }

                if (existing.MaterialCode != vw.MaterialCode)
                {
                    existing.MaterialCode = vw.MaterialCode;
                    changed = true;
                }

                var newStatus = ResolveStatusForExistingJob(
                    existing, isFinished, jobsWithProduction, jobsWithMaterial);
                if (newStatus != null && existing.JobStatus != newStatus)
                {
                    existing.JobStatus = newStatus;
                    changed = true;
                }

                if (changed)
                {
                    existing.UpdatedAt = DateTime.UtcNow;
                    jobOrderRepo.Update(existing);
                    result.Updated++;
                }
                else
                {
                    result.Skipped++;
                }
            }
            else
            {
                // INSERT: สร้าง job_order ใหม่จาก VwOrder
                var productName = productLookup.TryGetValue(vw.ProductCode, out var pn)
                    ? pn
                    : vw.ProductCode;

                var newJob = new JobOrder
                {
                    Id           = Guid.NewGuid(),
                    JobNo        = vw.JobNo,
                    JobId        = (uint)vw.Id,
                    ProductCode  = vw.ProductCode,
                    ProductName  = productName,
                    OrderQty     = vwOrderQty,
                    OrderDate    = vwOrderDate,
                    JobStatus    = isFinished ? CompletedStatus : PendingMatStatus,
                    MaterialCode = vw.MaterialCode,
                    IsCancelled  = false,
                    CreatedAt    = DateTime.UtcNow,
                };

                await jobOrderRepo.AddAsync(newJob);
                result.Created++;
            }
        }

        await _unitOfWork.SaveChangesAsync();
        await transaction.CommitAsync();

        return result;
    }

    // คืน null = ไม่ต้องเปลี่ยน, คืน string = สถานะใหม่ที่ต้องตั้ง
    // - finish_flag=1: upgrade เป็น COMPLETED ถ้ายังไม่ใช่
    // - finish_flag=0 + ปัจจุบัน COMPLETED: downgrade โดย derive จาก data จริง (ERP revert)
    // - finish_flag=0 + ปัจจุบัน ≠ COMPLETED: ปล่อย status เดิม (TPCS workflow คุมเอง)
    private static string? ResolveStatusForExistingJob(
        JobOrder existing,
        bool isFinished,
        HashSet<Guid> jobsWithProduction,
        HashSet<Guid> jobsWithMaterial)
    {
        if (isFinished)
        {
            return existing.JobStatus != CompletedStatus ? CompletedStatus : null;
        }

        if (existing.JobStatus == CompletedStatus)
        {
            if (jobsWithProduction.Contains(existing.Id)) return InProductionStatus;
            if (jobsWithMaterial.Contains(existing.Id))   return MatIssuedStatus;
            return PendingMatStatus;
        }

        return null;
    }
}
