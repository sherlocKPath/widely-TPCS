using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Interfaces;

public interface IProductionOrderService
{
    Task<PaginatedResult<ProductionOrderListDto>> GetListAsync(ProductionOrderFilterRequest filter);
    Task<PaginatedResult<ProductionOrderGroupDto>> GetGroupedListAsync(ProductionOrderFilterRequest filter);
    Task<ProductionOrderDetailDto?> GetByIdAsync(Guid id);
    Task<ProductionOrderDetailDto?> GetByJobOrderIdAsync(Guid jobOrderId);
    Task<bool> SaveRollHeightsAsync(SaveProductionRollHeightRequest request);
    Task<bool> SaveRemarkAsync(SaveProductionRemarkRequest request);
    Task<bool> UpdateDetailsAsync(Guid id, UpdateProductionDetailsRequest request);
    Task<bool> CreateProductionRecordAsync(Guid productionOrderId, SaveProductionRecordRequest request);
    Task<bool> UpdateProductionRecordAsync(Guid recordId, SaveProductionRecordRequest request);
    Task<bool> DeleteProductionRecordAsync(Guid recordId);
    Task<ProductionOrderDeleteInfoDto?> GetOrderDeleteInfoAsync(Guid orderId);
    Task<bool> DeleteProductionOrderAsync(Guid orderId);
    Task<Guid?> CreateAsync(CreateProductionOrderRequest request);
}
