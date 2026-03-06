using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Interfaces;

public interface IMaterialService
{
    Task<PaginatedResult<MaterialRequisitionGroupDto>> GetListAsync(MaterialFilterRequest filter);
    Task<MaterialRequisitionDetailDto?> GetDetailAsync(Guid id);
    Task CreateAsync(MaterialRequisitionSaveRequest request);
    Task UpdateAsync(Guid jobOrderId, MaterialRequisitionSaveRequest request);
    Task<MaterialRequisitionItemDto> AddItemAsync(Guid jobOrderId, MaterialRequisitionItemRequest item);
    Task UpdateItemAsync(Guid jobOrderId, Guid itemId, MaterialRequisitionItemRequest item);
    Task DeleteItemAsync(Guid jobOrderId, Guid itemId);
    Task<List<MaterialLookupDto>> LookupMaterialsAsync(string? search);
}
