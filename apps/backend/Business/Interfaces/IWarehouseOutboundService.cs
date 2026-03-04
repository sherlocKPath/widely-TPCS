using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Warehouse;

namespace TPCS.Api.Business.Interfaces;

public interface IWarehouseOutboundService
{
    Task<PaginatedResult<WarehouseOutboundSummaryDto>> GetDailyOutboundSummaryAsync(WarehouseOutboundFilterRequest filter);
    Task<WarehouseOutboundDetailDto?> GetOutboundDetailAsync(Guid id);
    Task<Guid> SaveOutboundAsync(WarehouseOutboundSaveRequest request, string? createdBy);
    Task<Guid> CreateEmptyOutboundAsync(DateTime date, string? createdBy);
    Task DeleteOutboundItemAsync(Guid itemId);
    Task DeleteOutboundAsync(Guid id);
}
