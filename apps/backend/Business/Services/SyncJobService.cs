using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class SyncJobService : ISyncJobService
{
    private const string DefaultStatusCode = "PENDING_MAT";
    private readonly IUnitOfWork _unitOfWork;

    public SyncJobService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<SyncJobResultDto> SyncAsync()
    {
        var result = new SyncJobResultDto();
        var cutoffDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-30));

        // 1. ดึง VwOrder ย้อนหลัง 30 วัน
        var vwOrders = await _unitOfWork.Repository<VwOrder>().Query()
            .Where(v => v.OrderDate >= cutoffDate)
            .ToListAsync();

        // 2. ดึง job_order ทั้งหมด → Dictionary by JobNo
        var existingJobs = await _unitOfWork.Repository<JobOrder>().Query()
            .ToDictionaryAsync(j => j.JobNo, j => j);

        // 3. ดึง vw_product → Dictionary by ProductCode (สำหรับ ProductName)
        var productLookup = await _unitOfWork.Repository<VwProduct>().Query()
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        var jobOrderRepo = _unitOfWork.Repository<JobOrder>();

        await using var transaction = await _unitOfWork.BeginTransactionAsync();

        foreach (var vw in vwOrders)
        {
            if (existingJobs.TryGetValue(vw.JobNo, out var existing))
            {
                // UPDATE: เฉพาะ field จาก ERP (ไม่แตะ JobStatus, IsCancelled, Remark)
                bool changed = false;

                if (existing.OrderQty != vw.OrderQty)
                {
                    existing.OrderQty = vw.OrderQty;
                    changed = true;
                }

                if (existing.OrderDate != vw.OrderDate)
                {
                    existing.OrderDate = vw.OrderDate;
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
                    ProductCode  = vw.ProductCode,
                    ProductName  = productName,
                    OrderQty     = vw.OrderQty,
                    OrderDate    = vw.OrderDate,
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
