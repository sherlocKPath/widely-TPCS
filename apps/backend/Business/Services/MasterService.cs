using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Master;

namespace TPCS.Api.Business.Services;

public class MasterService : IMasterService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ThepvimolDbContext _thepvimolDb;

    public MasterService(IUnitOfWork unitOfWork, ThepvimolDbContext thepvimolDb)
    {
        _unitOfWork = unitOfWork;
        _thepvimolDb = thepvimolDb;
    }

    public async Task<List<JobStatusDto>> GetJobStatusesAsync()
    {
        return await _unitOfWork.Repository<JobStatus>().Query()
            .Where(s => s.IsActive ?? false)
            .OrderBy(s => s.DisplayOrder)
            .Select(s => new JobStatusDto
            {
                StatusCode = s.StatusCode,
                StatusName = s.StatusName,
                DisplayOrder = s.DisplayOrder,
                IsActive = s.IsActive ?? false
            })
            .ToListAsync();
    }

    public async Task<List<ProductLookupDto>> GetProductLookupAsync(string? search = null)
    {
        var query = _thepvimolDb.VwProducts
            .Where(p => p.ProductCode.StartsWith("S")
                     || p.ProductCode.StartsWith("P")
                     || p.ProductCode.StartsWith("M"));

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(p => p.ProductCode.Contains(term) || p.ProductName.Contains(term));
        }

        return await query
            .OrderBy(p => p.ProductCode)
            .Take(50)
            .Select(p => new ProductLookupDto
            {
                ProductCode = p.ProductCode,
                ProductName = p.ProductName,
                ShortName = p.ProductShortName,
            })
            .ToListAsync();
    }

    public async Task<List<StockLocationLookupDto>> GetStockLocationLookupAsync(string? search = null)
    {
        var query = _thepvimolDb.VwStockLocations.AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(l => l.LocationCode.Contains(term)
                                  || (l.LocationName != null && l.LocationName.Contains(term)));
        }

        return await query
            .OrderBy(l => l.LocationCode)
            .Take(50)
            .Select(l => new StockLocationLookupDto
            {
                LocationCode = l.LocationCode,
                LocationName = l.LocationName,
            })
            .ToListAsync();
    }

    public async Task<List<InventoryLotLookupDto>> GetInventoryLotLookupAsync(string productCode, string? locationCode = null)
    {
        var query = _thepvimolDb.VwInventoryLots
            .Where(l => l.ItemCode == productCode);

        if (!string.IsNullOrWhiteSpace(locationCode))
        {
            query = query.Where(l => l.LocationCode == locationCode);
        }

        return await query
            .Where(l => l.CurrentStockQty != null && l.CurrentStockQty > 0)
            .OrderBy(l => l.LotNo)
            .Select(l => new InventoryLotLookupDto
            {
                LotNo = l.LotNo,
                SeqNo = l.SeqNo,
                CurrentStockQty = l.CurrentStockQty,
            })
            .ToListAsync();
    }

    public async Task<List<InventoryLocationLookupDto>> GetInventoryLocationLookupAsync(string itemCode)
    {
        var locations = await _thepvimolDb.VwInventoryLots
            .Where(l => l.ItemCode == itemCode)
            .GroupBy(l => l.LocationCode)
            .Select(g => new
            {
                LocationCode = g.Key,
                TotalStockQty = g.Sum(l => l.CurrentStockQty ?? 0),
            })
            .OrderBy(x => x.LocationCode)
            .ToListAsync();

        var locationNames = await _thepvimolDb.VwStockLocations
            .Where(s => locations.Select(l => l.LocationCode).Contains(s.LocationCode))
            .ToDictionaryAsync(s => s.LocationCode, s => s.LocationName);

        return locations.Select(l => new InventoryLocationLookupDto
        {
            LocationCode = l.LocationCode,
            LocationName = locationNames.GetValueOrDefault(l.LocationCode),
            TotalStockQty = l.TotalStockQty,
        }).ToList();
    }

    public async Task<List<LocationDto>> GetLocationsAsync()
    {
        return await _thepvimolDb.VwStockLocations
            .OrderBy(l => l.LocationCode)
            .Select(l => new LocationDto
            {
                LocationCode = l.LocationCode,
                LocationName = l.LocationName
            })
            .ToListAsync();
    }

    public async Task<List<LocationDto>> GetLocationsByItemCodeAsync(string itemCode)
    {
        return await _thepvimolDb.VwLocationItems
            .Where(l => l.ItemCode == itemCode)
            .OrderBy(l => l.LocationCode)
            .Select(l => new LocationDto
            {
                LocationCode = l.LocationCode,
                LocationName = l.LocationName
            })
            .ToListAsync();
    }

    public async Task<List<ShiftLookupDto>> GetShiftLookupAsync()
    {
        return await _unitOfWork.Repository<Shift>().Query()
            .Where(s => s.IsActive == true)
            .OrderBy(s => s.Name)
            .Select(s => new ShiftLookupDto
            {
                Id = s.Id,
                Name = s.Name,
                StartTime = s.StartTime,
                EndTime = s.EndTime,
            })
            .ToListAsync();
    }

    public async Task<List<MachineLookupDto>> GetMachineLookupAsync(string? type = null)
    {
        var query = _unitOfWork.Repository<Machine>().Query()
            .Where(m => m.IsActive == 1);

        if (!string.IsNullOrWhiteSpace(type))
        {
            query = query.Where(m => m.MachineType == type);
        }

        return await query
            .OrderBy(m => m.MachineCode)
            .Select(m => new MachineLookupDto
            {
                Id = m.Id,
                MachineCode = m.MachineCode,
                MachineName = m.MachineName,
            })
            .ToListAsync();
    }
}
