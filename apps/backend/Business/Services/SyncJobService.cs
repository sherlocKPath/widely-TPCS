using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class SyncJobService : ISyncJobService
{
    private const string DefaultStatusCode = "PENDING_MAT";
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

        await using var transaction = await _unitOfWork.BeginTransactionAsync();

        foreach (var vw in vwOrders)
        {
            // แปลง type ให้ตรงกับ JobOrder (decimal, DateOnly)
            var vwOrderQty = (decimal)(vw.OrderQty ?? 0);
            var vwOrderDate = vw.OrderDate.HasValue
                ? DateOnly.FromDateTime(vw.OrderDate.Value)
                : DateOnly.FromDateTime(DateTime.UtcNow);

            if (existingJobs.TryGetValue(vw.JobNo, out var existing))
            {
                // UPDATE: เฉพาะ field จาก ERP (ไม่แตะ JobStatus, IsCancelled, Remark)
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
                    JobStatus    = DefaultStatusCode,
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
}
