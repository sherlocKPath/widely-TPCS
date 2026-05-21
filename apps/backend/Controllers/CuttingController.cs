using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/production/cuttings")]
[Authorize]
public class CuttingController : ControllerBase
{
    private readonly ICuttingService _cuttingService;

    public CuttingController(ICuttingService cuttingService)
    {
        _cuttingService = cuttingService;
    }

    [HttpGet]
    public async Task<IActionResult> GetList([FromQuery] CuttingFilterRequest filter)
    {
        var result = await _cuttingService.GetListAsync(filter);
        return Ok(ApiResponse<PaginatedResult<CuttingListDto>>.Ok(result));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateCuttingRequest request)
    {
        try
        {
            var result = await _cuttingService.CreateAsync(request);
            return Ok(ApiResponse<CreateCuttingResponse>.Ok(result, "สร้างบันทึกการตัดสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<CreateCuttingResponse>.Fail(ex.Message));
        }
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetDetail(Guid id)
    {
        var result = await _cuttingService.GetDetailAsync(id);
        if (result == null)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูลบันทึกการตัด"));
        return Ok(ApiResponse<CuttingDetailDto>.Ok(result));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Save(Guid id, [FromBody] SaveCuttingRequest request)
    {
        try
        {
            await _cuttingService.SaveAsync(id, request);
            return Ok(ApiResponse<string>.Ok("", "บันทึกข้อมูลสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<string>.Fail(ex.Message));
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        try
        {
            var result = await _cuttingService.DeleteAsync(id);
            if (!result)
                return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูลบันทึกการตัดหรือลบไม่สำเร็จ"));

            return Ok(ApiResponse<bool>.Ok(true, "ลบบันทึกการตัดเรียบร้อยแล้ว"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<string>.Fail(ex.Message));
        }
    }

    [HttpGet("lookup/job-orders")]
    public async Task<IActionResult> LookupJobOrders([FromQuery] string? search)
    {
        var result = await _cuttingService.LookupJobOrdersAsync(search);
        return Ok(ApiResponse<List<JobOrderLookupDto>>.Ok(result));
    }

    [HttpGet("lookup/machines")]
    public async Task<IActionResult> LookupMachines()
    {
        var result = await _cuttingService.LookupMachinesAsync();
        return Ok(ApiResponse<List<MachineLookupDto>>.Ok(result));
    }

    [HttpGet("lookup/molding-totals")]
    public async Task<IActionResult> LookupMoldingTotals(
        [FromQuery] string? jobOrderIds,
        [FromQuery] Guid? excludeCuttingId)
    {
        if (string.IsNullOrWhiteSpace(jobOrderIds))
            return Ok(ApiResponse<List<MoldingTotalDto>>.Ok(new List<MoldingTotalDto>()));

        var ids = jobOrderIds.Split(',', StringSplitOptions.RemoveEmptyEntries)
            .Select(s => Guid.TryParse(s.Trim(), out var g) ? g : (Guid?)null)
            .Where(g => g.HasValue)
            .Select(g => g!.Value)
            .Distinct()
            .ToList();

        var result = await _cuttingService.GetMoldingTotalsAsync(ids, excludeCuttingId);
        return Ok(ApiResponse<List<MoldingTotalDto>>.Ok(result));
    }
}
