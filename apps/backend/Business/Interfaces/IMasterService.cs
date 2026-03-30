using TPCS.Api.DTOs.Master;

namespace TPCS.Api.Business.Interfaces;

public interface IMasterService
{
    Task<List<JobStatusDto>> GetJobStatusesAsync();
    Task<List<ProductLookupDto>> GetProductLookupAsync(string? search = null);
    Task<List<StockLocationLookupDto>> GetStockLocationLookupAsync(string? search = null);
    Task<List<InventoryLotLookupDto>> GetInventoryLotLookupAsync(string productCode, string? locationCode = null);
    Task<List<InventoryLocationLookupDto>> GetInventoryLocationLookupAsync(string itemCode);
    Task<List<LocationDto>> GetLocationsAsync();
    Task<List<LocationDto>> GetLocationsByItemCodeAsync(string itemCode);
    Task<List<ShiftLookupDto>> GetShiftLookupAsync();
    Task<List<MachineLookupDto>> GetMachineLookupAsync(string? type = null);
}
