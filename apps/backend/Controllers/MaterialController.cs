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

    [HttpGet]
    public async Task<IActionResult> GetList([FromQuery] MaterialFilterRequest filter)
    {
        var result = await _materialService.GetListAsync(filter);
        return Ok(ApiResponse<PaginatedResult<MaterialRequisitionGroupDto>>.Ok(result));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var result = await _materialService.GetByJobOrderIdAsync(id);
        if (result == null)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูล Job Order"));
        return Ok(ApiResponse<MaterialRequisitionDetailDto>.Ok(result));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] MaterialRequisitionSaveRequest request)
    {
        await _materialService.CreateAsync(request);
        return Ok(ApiResponse<string>.Ok("", "สร้างใบเบิกวัตถุดิบสำเร็จ"));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] MaterialRequisitionSaveRequest request)
    {
        await _materialService.UpdateAsync(id, request);
        return Ok(ApiResponse<string>.Ok("", "อัปเดตใบเบิกวัตถุดิบสำเร็จ"));
    }
}
