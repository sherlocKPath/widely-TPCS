using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Interfaces;

public interface ICuttingService
{
    Task<PaginatedResult<CuttingListDto>> GetListAsync(CuttingFilterRequest filter);
}
