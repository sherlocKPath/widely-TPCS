using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Warehouse;

namespace TPCS.Api.Business.Interfaces;

public interface IWarehouseService
{
    Task<PaginatedResult<WarehouseDailySummaryDto>> GetDailyInboundSummaryAsync(WarehouseInboundFilterRequest filter);

    Task<ApiResponse<WarehouseInboundDetailDto>> GetInboundDetailAsync(Guid id);

    Task<ApiResponse<string>> SaveInboundAsync(WarehouseInboundSaveRequest request);
}