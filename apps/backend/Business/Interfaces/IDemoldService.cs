using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Interfaces;

public interface IDemoldService
{
    Task<PaginatedResult<DemoldListDto>> GetListAsync(DemoldFilterRequest filter);
    Task<CreateDemoldResponse> CreateAsync(CreateDemoldRequest request);
    Task<DemoldDetailDto?> GetDetailAsync(Guid id);
    Task SaveAsync(Guid id, SaveDemoldRequest request);
    Task<List<JobOrderLookupDto>> LookupJobOrdersAsync(string? search);
    Task<List<PackSizeLookupDto>> LookupPackSizesAsync(string productCode);
}
