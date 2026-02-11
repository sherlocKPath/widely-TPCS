using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Master;

namespace TPCS.Api.Business.Services;

public class MasterService : IMasterService
{
    private readonly IUnitOfWork _unitOfWork;

    public MasterService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<List<JobStatusDto>> GetJobStatusesAsync(bool? isActive = null)
    {
        var query = _unitOfWork.Repository<JobStatus>().Query();

        if (isActive.HasValue)
            query = query.Where(s => s.IsActive == isActive.Value);

        return await query
            .OrderBy(s => s.DisplayOrder)
            .Select(s => new JobStatusDto
            {
                StatusCode = s.StatusCode,
                StatusName = s.StatusName,
                DisplayOrder = s.DisplayOrder,
                IsActive = s.IsActive
            })
            .ToListAsync();
    }
}
