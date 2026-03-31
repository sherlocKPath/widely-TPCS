using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Master;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/master")]
[Authorize]
public class MasterController : ControllerBase
{
    private readonly IMasterService _masterService;

    public MasterController(IMasterService masterService)
    {
        _masterService = masterService;
    }

    [HttpGet("job-statuses")]
    public async Task<IActionResult> GetJobStatuses()
    {
        var result = await _masterService.GetJobStatusesAsync();
        return Ok(ApiResponse<object>.Ok(result));
    }

    [HttpGet("products/lookup")]
    public async Task<IActionResult> GetProductLookup([FromQuery] string? search)
    {
        var result = await _masterService.GetProductLookupAsync(search);
        return Ok(ApiResponse<List<ProductLookupDto>>.Ok(result));
    }

    [HttpGet("stock-locations/lookup")]
    public async Task<IActionResult> GetStockLocationLookup([FromQuery] string? search)
    {
        var result = await _masterService.GetStockLocationLookupAsync(search);
        return Ok(ApiResponse<List<StockLocationLookupDto>>.Ok(result));
    }

    [HttpGet("inventory-lots/lookup")]
    public async Task<IActionResult> GetInventoryLotLookup([FromQuery] string productCode, [FromQuery] string? locationCode = null)
    {
        var result = await _masterService.GetInventoryLotLookupAsync(productCode, locationCode);
        return Ok(ApiResponse<List<InventoryLotLookupDto>>.Ok(result));
    }
    
    [HttpGet("inventory-locations/lookup")]
    public async Task<IActionResult> GetInventoryLocationLookup([FromQuery] string itemCode)
    {
        var result = await _masterService.GetInventoryLocationLookupAsync(itemCode);
        return Ok(ApiResponse<List<InventoryLocationLookupDto>>.Ok(result));
    }

    [HttpGet("locations")]
    public async Task<IActionResult> GetLocations()
    {
        var result = await _masterService.GetLocationsAsync();
        return Ok(ApiResponse<object>.Ok(result));
    }

    [HttpGet("locations/by-item")]
    public async Task<IActionResult> GetLocationsByItemCode([FromQuery] string itemCode)
    {
        var result = await _masterService.GetLocationsByItemCodeAsync(itemCode);
        return Ok(ApiResponse<List<LocationDto>>.Ok(result));
    }

    [HttpGet("shifts")]
    public async Task<IActionResult> GetShifts()
    {
        var result = await _masterService.GetShiftLookupAsync();
        return Ok(ApiResponse<List<ShiftLookupDto>>.Ok(result));
    }

    [HttpGet("machines")]
    public async Task<IActionResult> GetMachines([FromQuery] string? type = null)
    {
        var result = await _masterService.GetMachineLookupAsync(type);
        return Ok(ApiResponse<List<MachineLookupDto>>.Ok(result));
    }
}
