using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/production/demolds")]
[Authorize]
public class DemoldController : ControllerBase
{
    private readonly IDemoldService _demoldService;

    public DemoldController(IDemoldService demoldService)
    {
        _demoldService = demoldService;
    }

    private string? GetUsername() => User.FindFirst("username")?.Value;

    [HttpGet]
    public async Task<IActionResult> GetList([FromQuery] DemoldFilterRequest filter)
    {
        var result = await _demoldService.GetListAsync(filter);
        return Ok(ApiResponse<PaginatedResult<DemoldListDto>>.Ok(result));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateDemoldRequest request)
    {
        try
        {
            var result = await _demoldService.CreateAsync(request, GetUsername());
            return Ok(ApiResponse<CreateDemoldResponse>.Ok(result, "สร้างบันทึกการแกะสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<CreateDemoldResponse>.Fail(ex.Message));
        }
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetDetail(Guid id)
    {
        var result = await _demoldService.GetDetailAsync(id);
        if (result == null)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูลบันทึกการแกะ"));
        return Ok(ApiResponse<DemoldDetailDto>.Ok(result));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Save(Guid id, [FromBody] SaveDemoldRequest request)
    {
        try
        {
            await _demoldService.SaveAsync(id, request, GetUsername());
            return Ok(ApiResponse<string>.Ok("", "บันทึกข้อมูลสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<string>.Fail(ex.Message));
        }
    }

    [HttpGet("lookup/job-orders")]
    public async Task<IActionResult> LookupJobOrders([FromQuery] string? search)
    {
        var result = await _demoldService.LookupJobOrdersAsync(search);
        return Ok(ApiResponse<List<JobOrderLookupDto>>.Ok(result));
    }

    [HttpGet("lookup/pack-sizes/{productCode}")]
    public async Task<IActionResult> LookupPackSizes(string productCode)
    {
        var result = await _demoldService.LookupPackSizesAsync(productCode);
        return Ok(ApiResponse<List<PackSizeLookupDto>>.Ok(result));
    }
}
