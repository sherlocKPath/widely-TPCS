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

    // Mock data แทน DB view จากระบบอื่น (เฉพาะ basic fields, ไม่มี status)
    // TODO: เปลี่ยนเป็น query จาก DB view เมื่อพร้อม
    private static readonly List<MockViewRecord> MockViewData =
    [
        new("J104/0868", "TB-0000PL17-00", "PL17", 50000,  new DateTime(2025, 8, 14)),
        new("J105/0868", "TB-0000PL18-00", "PL18", 25000,  new DateTime(2025, 8, 15)),
        new("J106/0868", "TB-0000PL19-00", "PL19", 100000, new DateTime(2025, 8, 16)),
        new("J107/0868", "TB-0000PL20-00", "PL20", 30000,  new DateTime(2025, 8, 17)),
        new("J108/0868", "TB-0000PL21-00", "PL21", 15000,  new DateTime(2025, 8, 18)),
        new("J109/0868", "TB-0000PL22-00", "PL22", 45000,  new DateTime(2025, 8, 19)),
        new("J110/0868", "TB-0000PL23-00", "PL23", 80000,  new DateTime(2025, 8, 20)),
        new("J111/0868", "TB-0000PL24-00", "PL24", 200000, new DateTime(2025, 8, 21)),
        new("J112/0868", "TB-0000PL25-00", "PL25", 300000, new DateTime(2025, 8, 22)),
        new("J113/0868", "TB-0000PL26-00", "PL26", 12000,  new DateTime(2025, 8, 23)),
        new("J114/0868", "TB-0000PL27-00", "PL27", 5000,   new DateTime(2025, 8, 24)),
        new("J115/0868", "TB-0000PL28-00", "PL28", 40000,  new DateTime(2025, 8, 25)),
    ];

    public JobOrderService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<PaginatedResult<JobOrderDto>> GetJobOrdersAsync(JobOrderFilterRequest filter)
    {
        // 1. ดึง status lookup จาก job_status table (StatusCode → StatusName)
        var statusLookup = await _unitOfWork.Repository<JobStatus>().Query()
            .ToDictionaryAsync(s => s.StatusCode, s => s.StatusName);

        // 2. ดึง job_order records จาก DB → Dictionary by JobNo
        var jobOrderLookup = await _unitOfWork.Repository<JobOrder>().Query()
            .ToDictionaryAsync(j => j.JobNo, j => j.JobStatus);

        // 3. LEFT JOIN: mock view data + job_order status (default = PENDING_MAT)
        var query = MockViewData.Select(v =>
        {
            var statusCode = jobOrderLookup.TryGetValue(v.JobNo, out var dbStatus)
                ? dbStatus
                : DefaultStatusCode;

            return new JobOrderDto
            {
                JobNo = v.JobNo,
                ProductCode = v.ProductCode,
                ShortCode = v.ShortCode,
                Quantity = v.Quantity,
                OrderDate = v.OrderDate,
                StatusCode = statusCode,
                StatusName = statusLookup.TryGetValue(statusCode, out var name) ? name : statusCode,
            };
        }).AsEnumerable();

        // 4. Apply filters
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
            query = query.Where(j => j.StatusCode.Equals(filter.Status, StringComparison.OrdinalIgnoreCase));

        // 5. Pagination
        var filtered = query.ToList();
        var totalCount = filtered.Count;

        var items = filtered
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToList();

        return new PaginatedResult<JobOrderDto>(items, totalCount, filter.Page, filter.PageSize);
    }

    private record MockViewRecord(string JobNo, string ProductCode, string ShortCode, int Quantity, DateTime OrderDate);
}
