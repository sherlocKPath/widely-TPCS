using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Interfaces;

public interface IMaterialService
{
    Task<PaginatedResult<MaterialRequisitionGroupDto>> GetListAsync(MaterialFilterRequest filter);
    Task<MaterialRequisitionDetailDto?> GetDetailAsync(Guid id);
    Task CreateAsync(MaterialRequisitionSaveRequest request, string? username);
    Task UpdateAsync(Guid jobOrderId, MaterialRequisitionSaveRequest request, string? username);
    Task<MaterialRequisitionItemDto> AddItemAsync(Guid jobOrderId, MaterialRequisitionItemRequest item, string? username);
    Task UpdateItemAsync(Guid jobOrderId, Guid itemId, MaterialRequisitionItemRequest item, string? username);
    Task DeleteItemAsync(Guid jobOrderId, Guid itemId);
    Task<List<MaterialLookupDto>> LookupMaterialsAsync(string? search);
}
