using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Interfaces;

public interface ICuttingService
{
    Task<PaginatedResult<CuttingListDto>> GetListAsync(CuttingFilterRequest filter);
    Task<CreateCuttingResponse> CreateAsync(CreateCuttingRequest request);
    Task<CuttingDetailDto?> GetDetailAsync(Guid id);
    Task SaveAsync(Guid id, SaveCuttingRequest request);
    Task<bool> DeleteAsync(Guid id);
    Task<List<JobOrderLookupDto>> LookupJobOrdersAsync(string? search);
    Task<List<MachineLookupDto>> LookupMachinesAsync();
    Task<List<MoldingTotalDto>> GetMoldingTotalsAsync(List<Guid> jobOrderIds, Guid? excludeCuttingId = null);
}
