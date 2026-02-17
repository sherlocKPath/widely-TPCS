using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Warehouse;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/warehouse/inbound")]
[Authorize] // เปิดใช้งานเมื่อระบบ Authen พร้อม
public class WarehouseInboundController : ControllerBase
{
    private readonly IWarehouseService _warehouseService;

    public WarehouseInboundController(IWarehouseService warehouseService)
    {
        _warehouseService = warehouseService;
    }

    [HttpGet("daily-summary")]
    public async Task<IActionResult> GetDailySummary([FromQuery] WarehouseInboundFilterRequest filter)
    {
        var result = await _warehouseService.GetDailyInboundSummaryAsync(filter);
        return Ok(ApiResponse<PaginatedResult<WarehouseDailySummaryDto>>.Ok(result));
    }
}