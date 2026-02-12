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
}
