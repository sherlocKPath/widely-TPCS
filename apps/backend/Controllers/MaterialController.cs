using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/production/materials")]
[Authorize]
public class MaterialController : ControllerBase
{
    private readonly IMaterialService _materialService;

    public MaterialController(IMaterialService materialService)
    {
        _materialService = materialService;
    }

    private string? GetUsername() => User.FindFirst("username")?.Value;

    [HttpGet]
    public async Task<IActionResult> GetList([FromQuery] MaterialFilterRequest filter)
    {
        var result = await _materialService.GetListAsync(filter);
        return Ok(ApiResponse<PaginatedResult<MaterialRequisitionGroupDto>>.Ok(result));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetDetail(Guid id)
    {
        var result = await _materialService.GetDetailAsync(id);
        if (result == null)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูล Job Order"));
        return Ok(ApiResponse<MaterialRequisitionDetailDto>.Ok(result));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] MaterialRequisitionSaveRequest request)
    {
        try
        {
            await _materialService.CreateAsync(request, GetUsername());
            return Ok(ApiResponse<string>.Ok("", "สร้างใบเบิกวัตถุดิบสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<string>.Fail(ex.Message));
        }
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] MaterialRequisitionSaveRequest request)
    {
        try
        {
            await _materialService.UpdateAsync(id, request, GetUsername());
            return Ok(ApiResponse<string>.Ok("", "อัปเดตใบเบิกวัตถุดิบสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<string>.Fail(ex.Message));
        }
    }

    [HttpPost("{jobOrderId:guid}/items")]
    public async Task<IActionResult> AddItem(Guid jobOrderId, [FromBody] MaterialRequisitionItemRequest item)
    {
        try
        {
            var result = await _materialService.AddItemAsync(jobOrderId, item, GetUsername());
            return Ok(ApiResponse<MaterialRequisitionItemDto>.Ok(result, "เพิ่มรายการเบิกวัตถุดิบสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<string>.Fail(ex.Message));
        }
    }

    [HttpPut("{jobOrderId:guid}/items/{itemId:guid}")]
    public async Task<IActionResult> UpdateItem(Guid jobOrderId, Guid itemId, [FromBody] MaterialRequisitionItemRequest item)
    {
        try
        {
            await _materialService.UpdateItemAsync(jobOrderId, itemId, item, GetUsername());
            return Ok(ApiResponse<string>.Ok("", "อัปเดตรายการเบิกวัตถุดิบสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<string>.Fail(ex.Message));
        }
    }

    [HttpDelete("{jobOrderId:guid}/items/{itemId:guid}")]
    public async Task<IActionResult> DeleteItem(Guid jobOrderId, Guid itemId)
    {
        try
        {
            await _materialService.DeleteItemAsync(jobOrderId, itemId);
            return Ok(ApiResponse<string>.Ok("", "ลบรายการเบิกวัตถุดิบสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<string>.Fail(ex.Message));
        }
    }

    [HttpGet("lookup/materials")]
    public async Task<IActionResult> LookupMaterials([FromQuery] string? search)
    {
        var result = await _materialService.LookupMaterialsAsync(search);
        return Ok(ApiResponse<List<MaterialLookupDto>>.Ok(result));
    }
}
