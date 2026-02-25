using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Interfaces;

public interface IMaterialService
{
    Task<PaginatedResult<MaterialRequisitionGroupDto>> GetListAsync(MaterialFilterRequest filter);
    Task<MaterialRequisitionDetailDto?> GetDetailAsync(Guid id);
    Task CreateAsync(MaterialRequisitionSaveRequest request);
    Task UpdateAsync(Guid jobOrderId, MaterialRequisitionSaveRequest request);
    Task<List<MaterialLookupDto>> LookupMaterialsAsync(string? search);
}
