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

    [HttpGet("{id}")]
    public async Task<IActionResult> GetDetail(Guid id)
    {
        var result = await _warehouseService.GetInboundDetailAsync(id);
        if (!result.Success) return NotFound(result);
        return Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> SaveInbound([FromBody] WarehouseInboundSaveRequest request)
    {
        var result = await _warehouseService.SaveInboundAsync(request);
        if (!result.Success) return BadRequest(result);
        return Ok(result);
    }

    [HttpPost("create-empty")]
    public async Task<IActionResult> CreateEmptyInbound([FromBody] string date)
    {
        // เราส่ง date มาใน body ของ request
        var result = await _warehouseService.CreateEmptyInboundAsync(date);
        if (!result.Success)
        {
            return BadRequest(result);
        }
        return Ok(result); // จะส่ง GUID ใหม่กลับไป
    }

    [HttpDelete("item/{id}")]
    public async Task<IActionResult> DeleteInboundItem(Guid id)
    {
        var result = await _warehouseService.DeleteInboundItemAsync(id);
        if (!result.Success)
        {
            return NotFound(result); // หรือ BadRequest ตามความเหมาะสม
        }
        return Ok(result);
    }

    [HttpDelete("{idOrDate}")]
    public async Task<IActionResult> DeleteInbound(string idOrDate)
    {
        var result = await _warehouseService.DeleteInboundAsync(idOrDate);
        if (!result.Success)
        {
            return BadRequest(result);
        }
        return Ok(result);
    }
}