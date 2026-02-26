using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DTOs.Master;

namespace TPCS.Api.Business.Services;

public class MasterService : IMasterService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ThepvimolDbContext _thepvimolContext;

    public MasterService(IUnitOfWork unitOfWork, ThepvimolDbContext thepvimolContext)
    {
        _unitOfWork = unitOfWork;
        _thepvimolContext = thepvimolContext;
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

    public async Task<List<LocationDto>> GetLocationsAsync()
    {
        return await _thepvimolContext.VwStockLocations
            .OrderBy(l => l.LocationCode)
            .Select(l => new LocationDto
            {
                LocationCode = l.LocationCode,
                LocationName = l.LocationName
            })
            .ToListAsync();
    }
}
