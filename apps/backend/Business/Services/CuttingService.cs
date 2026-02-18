using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class CuttingService : ICuttingService
{
    // Mockup data — จะเปลี่ยนเป็นดึงจาก DB ภายหลัง
    private static readonly List<CuttingListDto> MockData =
    [
        new()
        {
            Id = "CUT-001",
            JobNo = "J104/0868",
            ProductCode = "TB-0000PL17-00",
            ProductShortName = "PP-PL17 FB ถาด",
            MachineCode = "MC 6, 6A",
            MfgDate = new DateOnly(2026, 1, 1),
            StartTime = "19:00",
            EndTime = "04:00",
            Shift = "B",
            TotalA = 1070,
            TotalB = 0,
            CreatedBy = "admin_staff",
            UpdatedBy = "supervisor_01",
        },
        new()
        {
            Id = "CUT-002",
            JobNo = "J105/0868",
            ProductCode = "TB-0000PL18-00",
            ProductShortName = "PP-PL18 BK",
            MachineCode = "MC 5",
            MfgDate = new DateOnly(2026, 1, 2),
            StartTime = "07:00",
            EndTime = "19:00",
            Shift = "A",
            TotalA = 500,
            TotalB = 12,
            CreatedBy = "operator_02",
            UpdatedBy = null,
        },
        new()
        {
            Id = "CUT-003",
            JobNo = "J106/0868",
            ProductCode = "TB-0000PL19-00",
            ProductShortName = "PP-PL19 WH ฝา",
            MachineCode = "MC 3",
            MfgDate = new DateOnly(2026, 1, 3),
            StartTime = "07:00",
            EndTime = "19:00",
            Shift = "A",
            TotalA = 820,
            TotalB = 5,
            CreatedBy = "operator_03",
            UpdatedBy = "admin_staff",
        },
        new()
        {
            Id = "CUT-004",
            JobNo = "J107/0868",
            ProductCode = "TB-0000PL20-00",
            ProductShortName = "PP-PL20 CL",
            MachineCode = "MC 2, 2A",
            MfgDate = new DateOnly(2026, 1, 3),
            StartTime = "19:00",
            EndTime = "04:00",
            Shift = "B",
            TotalA = 640,
            TotalB = 8,
            CreatedBy = "admin_staff",
            UpdatedBy = null,
        },
        new()
        {
            Id = "CUT-005",
            JobNo = "J108/0868",
            ProductCode = "TB-0000PL17-01",
            ProductShortName = "PP-PL17 FB ฝา",
            MachineCode = "MC 6",
            MfgDate = new DateOnly(2026, 1, 4),
            StartTime = "07:00",
            EndTime = "19:00",
            Shift = "A",
            TotalA = 930,
            TotalB = 0,
            CreatedBy = "operator_02",
            UpdatedBy = "supervisor_01",
        },
    ];

    public Task<PaginatedResult<CuttingListDto>> GetListAsync(CuttingFilterRequest filter)
    {
        var query = MockData.AsEnumerable();

        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            query = query.Where(x => x.JobNo.Contains(filter.JobNo, StringComparison.OrdinalIgnoreCase));

        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
            query = query.Where(x =>
                x.ProductCode.Contains(filter.ProductCode, StringComparison.OrdinalIgnoreCase) ||
                (x.ProductShortName?.Contains(filter.ProductCode, StringComparison.OrdinalIgnoreCase) ?? false));

        if (!string.IsNullOrWhiteSpace(filter.MachineCode))
            query = query.Where(x => x.MachineCode.Contains(filter.MachineCode, StringComparison.OrdinalIgnoreCase));

        if (!string.IsNullOrWhiteSpace(filter.Shift))
            query = query.Where(x => x.Shift.Equals(filter.Shift, StringComparison.OrdinalIgnoreCase));

        if (filter.StartDate.HasValue)
            query = query.Where(x => x.MfgDate >= DateOnly.FromDateTime(filter.StartDate.Value));

        if (filter.EndDate.HasValue)
            query = query.Where(x => x.MfgDate <= DateOnly.FromDateTime(filter.EndDate.Value));

        var list = query.OrderByDescending(x => x.MfgDate).ToList();
        var items = list
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToList();

        return Task.FromResult(new PaginatedResult<CuttingListDto>(items, list.Count, filter.Page, filter.PageSize));
    }
}
