using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class DemoldService : IDemoldService
{
    private readonly IUnitOfWork _unitOfWork;

    public DemoldService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<PaginatedResult<DemoldListDto>> GetListAsync(DemoldFilterRequest filter)
    {
        var productLookup = await _unitOfWork.Repository<VwProduct>().Query()
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        var query = _unitOfWork.Repository<Demold>().Query()
            .Include(d => d.DemoldItems)
                .ThenInclude(di => di.PackSize)
            .Include(d => d.DemoldItems)
                .ThenInclude(di => di.DemoldStaffs)
            .AsQueryable();

        // Filter by date range
        if (filter.StartDate.HasValue)
            query = query.Where(d => d.DemoldDate >= DateOnly.FromDateTime(filter.StartDate.Value));

        if (filter.EndDate.HasValue)
            query = query.Where(d => d.DemoldDate <= DateOnly.FromDateTime(filter.EndDate.Value));

        // Filter by JobNo or ProductCode (on DemoldItems)
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            query = query.Where(d => d.DemoldItems.Any(di =>
                di.JobNo != null && di.JobNo.Contains(filter.JobNo)));

        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
            query = query.Where(d => d.DemoldItems.Any(di =>
                di.ProductCode.Contains(filter.ProductCode)));

        var totalCount = await query.CountAsync();

        var demolds = await query
            .OrderByDescending(d => d.DemoldDate)
            .ThenByDescending(d => d.CreatedAt)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        var items = demolds.Select(d => new DemoldListDto
        {
            Id = d.Id,
            DemoldDate = d.DemoldDate,
            StartTime = d.StartTime,
            EndTime = d.EndTime,
            Remark = d.Remark,
            CreatedBy = d.CreatedBy,
            UpdatedBy = d.UpdatedBy,
            ItemCount = d.DemoldItems.Count,
            StaffCount = d.DemoldItems.SelectMany(di => di.DemoldStaffs).Select(s => s.StaffId).Distinct().Count(),
            TotalQty = d.DemoldItems.SelectMany(di => di.DemoldStaffs).Sum(s => s.QtySum ?? 0),
            Items = d.DemoldItems.Select(di => new DemoldItemSummaryDto
            {
                Id = di.Id,
                JobNo = di.JobNo,
                ProductCode = di.ProductCode,
                ProductShortName = productLookup.TryGetValue(di.ProductCode, out var sn) ? sn : di.ProductCode,
                PackSizeCode = di.PackSize?.PackSizeCode,
                PackSizeAmount = di.PackSizeAmount,
                StaffCount = di.DemoldStaffs.Count,
                TotalQty = di.DemoldStaffs.Sum(s => s.QtySum ?? 0),
            }).ToList(),
        }).ToList();

        return new PaginatedResult<DemoldListDto>(items, totalCount, filter.Page, filter.PageSize);
    }
}
