using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Interfaces;

public interface IDemoldService
{
    Task<PaginatedResult<DemoldListDto>> GetListAsync(DemoldFilterRequest filter);
    Task<CreateDemoldResponse> CreateAsync(CreateDemoldRequest request, string? username);
    Task<DemoldDetailDto?> GetDetailAsync(Guid id);
    Task SaveAsync(Guid id, SaveDemoldRequest request, string? username);
    Task<bool> DeleteAsync(Guid id);
    Task<List<JobOrderLookupDto>> LookupJobOrdersAsync(string? search);
    Task<List<PackSizeLookupDto>> LookupPackSizesAsync(string productCode);
    Task<List<DemoldValidationDto>> GetDemoldValidationAsync(List<Guid> jobOrderIds, Guid? excludeDemoldId = null);
}
