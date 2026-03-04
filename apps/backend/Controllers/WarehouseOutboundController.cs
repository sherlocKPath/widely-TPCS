using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Warehouse;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/warehouse/outbound")]
[Authorize]
public class WarehouseOutboundController : ControllerBase
{
    private readonly IWarehouseOutboundService _outboundService;
    private readonly ILogger<WarehouseOutboundController> _logger;

    public WarehouseOutboundController(IWarehouseOutboundService outboundService, ILogger<WarehouseOutboundController> logger)
    {
        _outboundService = outboundService;
        _logger = logger;
    }

    private string? GetUsername() => User.FindFirst("username")?.Value;

    /// <summary>GET /api/warehouse/outbound/daily-summary</summary>
    [HttpGet("daily-summary")]
    public async Task<IActionResult> GetDailySummary([FromQuery] WarehouseOutboundFilterRequest filter)
    {
        var result = await _outboundService.GetDailyOutboundSummaryAsync(filter);
        return Ok(ApiResponse<PaginatedResult<WarehouseOutboundSummaryDto>>.Ok(result));
    }

    /// <summary>GET /api/warehouse/outbound/{id}</summary>
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetDetail(Guid id)
    {
        var result = await _outboundService.GetOutboundDetailAsync(id);
        if (result == null)
            return NotFound(ApiResponse<object>.Fail("ไม่พบรายการเบิกสินค้า"));
        return Ok(ApiResponse<WarehouseOutboundDetailDto>.Ok(result));
    }

    /// <summary>POST /api/warehouse/outbound — Create or Update</summary>
    [HttpPost]
    public async Task<IActionResult> Save([FromBody] WarehouseOutboundSaveRequest request)
    {
        var id = await _outboundService.SaveOutboundAsync(request, GetUsername());

        _logger.LogInformation(
            "Warehouse outbound saved: Id={Id} Date={Date} By={User}",
            id, request.IssueDate.ToString("yyyy-MM-dd"), GetUsername());

        return Ok(ApiResponse<string>.Ok(id.ToString(), "บันทึกรายการเบิกสินค้าสำเร็จ"));
    }

    /// <summary>POST /api/warehouse/outbound/create-empty?date=2026-03-02</summary>
    [HttpPost("create-empty")]
    public async Task<IActionResult> CreateEmpty([FromQuery] DateTime? date)
    {
        var id = await _outboundService.CreateEmptyOutboundAsync(date ?? DateTime.Today, GetUsername());
        return Ok(ApiResponse<string>.Ok(id.ToString(), "สร้างรายการเบิกสินค้าสำเร็จ"));
    }

    /// <summary>DELETE /api/warehouse/outbound/item/{itemId}</summary>
    [HttpDelete("item/{itemId:guid}")]
    public async Task<IActionResult> DeleteItem(Guid itemId)
    {
        await _outboundService.DeleteOutboundItemAsync(itemId);

        _logger.LogInformation("Warehouse outbound item deleted: ItemId={ItemId} By={User}", itemId, GetUsername());

        return Ok(ApiResponse<string>.Ok(itemId.ToString(), "ลบรายการสินค้าสำเร็จ"));
    }

    /// <summary>DELETE /api/warehouse/outbound/{id}</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        await _outboundService.DeleteOutboundAsync(id);

        _logger.LogInformation("Warehouse outbound deleted: Id={Id} By={User}", id, GetUsername());

        return Ok(ApiResponse<string>.Ok(id.ToString(), "ลบรายการเบิกสินค้าสำเร็จ"));
    }
}
