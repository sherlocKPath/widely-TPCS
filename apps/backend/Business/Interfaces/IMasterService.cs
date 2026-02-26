using TPCS.Api.DTOs.Master;

namespace TPCS.Api.Business.Interfaces;

public interface IMasterService
{
    Task<List<JobStatusDto>> GetJobStatusesAsync();
    Task<List<LocationDto>> GetLocationsAsync();
}
