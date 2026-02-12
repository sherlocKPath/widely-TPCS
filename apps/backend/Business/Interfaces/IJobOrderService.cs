using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Interfaces;

public interface IJobOrderService
{
    Task<PaginatedResult<JobOrderDto>> GetJobOrdersAsync(JobOrderFilterRequest filter);
}
