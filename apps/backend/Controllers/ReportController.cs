using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Report;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/reports")]
[Authorize]
public class ReportController : ControllerBase
{
    private readonly IReportService _reportService;

    public ReportController(IReportService reportService)
    {
        _reportService = reportService;
    }

    /// <summary>Report 1: ขึ้นรูป vs เบิกวัตถุดิบ</summary>
    [AllowAnonymous] // TODO: remove after testing
    [HttpGet("molding-vs-material")]
    public async Task<IActionResult> GetMoldingVsMaterial([FromQuery] ReportFilterRequest filter)
    {
        var result = await _reportService.GetMoldingVsMaterialAsync(filter);
        return Ok(ApiResponse<MoldingVsMaterialReportDto>.Ok(result));
    }

    /// <summary>Report 2: แกะสินค้า vs เข้าคลัง</summary>
    [AllowAnonymous] // TODO: remove after testing
    [HttpGet("demold-vs-warehouse")]
    public async Task<IActionResult> GetDemoldVsWarehouse([FromQuery] ReportFilterRequest filter)
    {
        var result = await _reportService.GetDemoldVsWarehouseAsync(filter);
        return Ok(ApiResponse<DemoldVsWarehouseReportDto>.Ok(result));
    }
}
