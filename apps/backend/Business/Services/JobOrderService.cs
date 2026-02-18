using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class JobOrderService : IJobOrderService
{
    private const string DefaultStatusCode = "PENDING_MAT";

    private readonly IUnitOfWork _unitOfWork;

    public JobOrderService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<PaginatedResult<JobOrderDto>> GetJobOrdersAsync(JobOrderFilterRequest filter)
    {
        // 1. ดึง status lookup จาก job_status table (StatusCode → StatusName)
        var statusLookup = await _unitOfWork.Repository<JobStatus>().Query()
            .ToDictionaryAsync(s => s.StatusCode, s => s.StatusName);

        // 2. ดึง job_order records จาก DB → Dictionary by JobNo (Id + JobStatus)
        var jobOrderLookup = await _unitOfWork.Repository<JobOrder>().Query()
            .ToDictionaryAsync(j => j.JobNo, j => new { j.Id, j.JobStatus });

        // 3. ดึง vw_product → Dictionary by ProductCode (สำหรับ ShortCode)
        var productLookup = await _unitOfWork.Repository<VwProduct>().Query()
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        // 4. ดึง vw_order ทั้งหมด แล้ว map เป็น JobOrderDto
        var orders = await _unitOfWork.Repository<VwOrder>().Query().ToListAsync();

        var query = orders.Select(v =>
        {
            var hasJobOrder = jobOrderLookup.TryGetValue(v.JobNo, out var dbJob);
            var statusCode = hasJobOrder ? dbJob!.JobStatus : DefaultStatusCode;

            var shortCode = productLookup.TryGetValue(v.ProductCode, out var sc) ? sc : v.ProductCode;

            return new JobOrderDto
            {
                Id          = hasJobOrder ? dbJob!.Id : Guid.Empty,
                JobNo       = v.JobNo,
                ProductCode = v.ProductCode,
                ShortCode   = shortCode,
                Quantity    = (int)v.OrderQty,
                OrderDate   = v.OrderDate.ToDateTime(TimeOnly.MinValue),
                StatusCode  = statusCode,
                StatusName  = statusLookup.TryGetValue(statusCode, out var name) ? name : statusCode,
            };
        }).AsEnumerable();

        // 5. Apply filters
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            query = query.Where(j => j.JobNo.Contains(filter.JobNo, StringComparison.OrdinalIgnoreCase));

        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
            query = query.Where(j =>
                j.ProductCode.Contains(filter.ProductCode, StringComparison.OrdinalIgnoreCase) ||
                j.ShortCode.Contains(filter.ProductCode, StringComparison.OrdinalIgnoreCase));

        if (filter.StartDate.HasValue)
            query = query.Where(j => j.OrderDate >= filter.StartDate.Value);

        if (filter.EndDate.HasValue)
            query = query.Where(j => j.OrderDate <= filter.EndDate.Value);

        if (!string.IsNullOrWhiteSpace(filter.Status))
        {
            var statuses = filter.Status
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .ToList();

            if (statuses.Count == 1)
                query = query.Where(j => j.StatusCode.Equals(statuses[0], StringComparison.OrdinalIgnoreCase));
            else
                query = query.Where(j => statuses.Any(s => s.Equals(j.StatusCode, StringComparison.OrdinalIgnoreCase)));
        }

        // 6. Pagination
        var filtered = query.ToList();
        var totalCount = filtered.Count;

        var items = filtered
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToList();

        return new PaginatedResult<JobOrderDto>(items, totalCount, filter.Page, filter.PageSize);
    }
}
