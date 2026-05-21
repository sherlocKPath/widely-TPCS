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
    private readonly ILogger<DemoldController> _logger;

    public DemoldController(IDemoldService demoldService, ILogger<DemoldController> logger)
    {
        _demoldService = demoldService;
        _logger = logger;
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

            _logger.LogInformation(
                "Demold created: Id={Id} Date={Date} By={User}",
                result.Id, request.DemoldDate, GetUsername());

            return Ok(ApiResponse<CreateDemoldResponse>.Ok(result, "สร้างบันทึกการแกะสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(
                "Demold create failed: Date={Date} By={User} Reason={Reason}",
                request.DemoldDate, GetUsername(), ex.Message);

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

            _logger.LogInformation(
                "Demold saved: Id={Id} By={User}",
                id, GetUsername());

            return Ok(ApiResponse<string>.Ok("", "บันทึกข้อมูลสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(
                "Demold save failed: Id={Id} By={User} Reason={Reason}",
                id, GetUsername(), ex.Message);

            return BadRequest(ApiResponse<string>.Fail(ex.Message));
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        try
        {
            var result = await _demoldService.DeleteAsync(id);
            if (!result)
                return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูลบันทึกการแกะหรือลบไม่สำเร็จ"));

            _logger.LogInformation("Demold deleted: Id={Id} By={User}", id, GetUsername());

            return Ok(ApiResponse<bool>.Ok(true, "ลบบันทึกการแกะเรียบร้อยแล้ว"));
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(
                "Demold delete failed: Id={Id} By={User} Reason={Reason}",
                id, GetUsername(), ex.Message);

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

    [HttpGet("lookup/validation-limits")]
    public async Task<IActionResult> LookupValidationLimits(
        [FromQuery] string? jobOrderIds,
        [FromQuery] Guid? excludeDemoldId)
    {
        if (string.IsNullOrWhiteSpace(jobOrderIds))
            return Ok(ApiResponse<List<DemoldValidationDto>>.Ok(new List<DemoldValidationDto>()));

        var ids = jobOrderIds.Split(',', StringSplitOptions.RemoveEmptyEntries)
            .Select(s => Guid.TryParse(s.Trim(), out var g) ? g : (Guid?)null)
            .Where(g => g.HasValue)
            .Select(g => g!.Value)
            .Distinct()
            .ToList();

        var result = await _demoldService.GetDemoldValidationAsync(ids, excludeDemoldId);
        return Ok(ApiResponse<List<DemoldValidationDto>>.Ok(result));
    }
}
