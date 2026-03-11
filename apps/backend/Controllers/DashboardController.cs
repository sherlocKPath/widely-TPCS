using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Dashboard;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public DashboardController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    /// <summary>
    /// Returns KPI summary for the given date (defaults to today).
    /// Query param: ?date=2026-03-02
    /// </summary>
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary([FromQuery] DateOnly? date)
    {
        var result = await _dashboardService.GetSummaryAsync(date);
        return Ok(ApiResponse<DashboardSummaryDto>.Ok(result));
    }

    /// <summary>
    /// Returns production orders that are currently active (today + current time within start/end).
    /// </summary>
    [HttpGet("active-productions")]
    public async Task<IActionResult> GetActiveProductions()
    {
        var result = await _dashboardService.GetActiveProductionOrdersAsync();
        return Ok(ApiResponse<List<ActiveProductionOrderDto>>.Ok(result));
    }
}
