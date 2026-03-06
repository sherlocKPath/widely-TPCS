using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/production/orders")]
[Authorize]
public class ProductionController : ControllerBase
{
    private readonly IProductionOrderService _productionOrderService;

    public ProductionController(IProductionOrderService productionOrderService)
    {
        _productionOrderService = productionOrderService;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateProductionOrderRequest request)
    {
        var id = await _productionOrderService.CreateAsync(request);
        if (id == null)
            return BadRequest(ApiResponse<object>.Fail("ไม่สามารถสร้าง Production Order ได้"));

        return Ok(ApiResponse<Guid>.Ok(id.Value, "สร้าง Production Order เรียบร้อยแล้ว"));
    }

    [HttpGet]
    public async Task<IActionResult> GetList([FromQuery] ProductionOrderFilterRequest filter)
    {
        var result = await _productionOrderService.GetListAsync(filter);
        return Ok(ApiResponse<PaginatedResult<ProductionOrderListDto>>.Ok(result));
    }

    [HttpGet("grouped")]
    public async Task<IActionResult> GetGroupedList([FromQuery] ProductionOrderFilterRequest filter)
    {
        var result = await _productionOrderService.GetGroupedListAsync(filter);
        return Ok(ApiResponse<PaginatedResult<ProductionOrderGroupDto>>.Ok(result));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var result = await _productionOrderService.GetByIdAsync(id);
        if (result == null)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูล Production Order"));
        return Ok(ApiResponse<ProductionOrderDetailDto>.Ok(result));
    }

    [HttpGet("by-job-order/{jobOrderId:guid}")]
    public async Task<IActionResult> GetByJobOrderId(Guid jobOrderId)
    {
        var result = await _productionOrderService.GetByJobOrderIdAsync(jobOrderId);
        if (result == null)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูล Job Order"));
        return Ok(ApiResponse<ProductionOrderDetailDto>.Ok(result));
    }

    [HttpPost("roll-heights")]
    public async Task<IActionResult> SaveRollHeights([FromBody] SaveProductionRollHeightRequest request)
    {
        var result = await _productionOrderService.SaveRollHeightsAsync(request);
        if (!result)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูล Production Order หรือบันทึกไม่สำเร็จ"));
        
        return Ok(ApiResponse<bool>.Ok(true, "บันทึกความสูงเรียบร้อยแล้ว"));
    }

    [HttpPost("remarks")]
    public async Task<IActionResult> SaveRemark([FromBody] SaveProductionRemarkRequest request)
    {
        var result = await _productionOrderService.SaveRemarkAsync(request);
        if (!result)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูล Production Order หรือบันทึกไม่สำเร็จ"));

        return Ok(ApiResponse<bool>.Ok(true, "บันทึกข้อมูลเรียบร้อยแล้ว"));
    }

    [HttpPut("{id:guid}/details")]
    public async Task<IActionResult> UpdateDetails(Guid id, [FromBody] UpdateProductionDetailsRequest request)
    {
        var result = await _productionOrderService.UpdateDetailsAsync(id, request);
        if (!result)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูล Production Order หรือบันทึกไม่สำเร็จ"));

        return Ok(ApiResponse<bool>.Ok(true, "บันทึกข้อมูลเรียบร้อยแล้ว"));
    }

    [HttpPost("{id:guid}/records")]
    public async Task<IActionResult> CreateRecord(Guid id, [FromBody] SaveProductionRecordRequest request)
    {
        var result = await _productionOrderService.CreateProductionRecordAsync(id, request);
        if (!result)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูล Production Order หรือบันทึกไม่สำเร็จ"));

        return Ok(ApiResponse<bool>.Ok(true, "บันทึกข้อมูลม้วนเรียบร้อยแล้ว"));
    }

    [HttpPut("records/{recordId:guid}")]
    public async Task<IActionResult> UpdateRecord(Guid recordId, [FromBody] SaveProductionRecordRequest request)
    {
        var result = await _productionOrderService.UpdateProductionRecordAsync(recordId, request);
        if (!result)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูลม้วนหรือบันทึกไม่สำเร็จ"));

        return Ok(ApiResponse<bool>.Ok(true, "แก้ไขข้อมูลม้วนเรียบร้อยแล้ว"));
    }

    [HttpDelete("records/{recordId:guid}")]
    public async Task<IActionResult> DeleteRecord(Guid recordId)
    {
        var result = await _productionOrderService.DeleteProductionRecordAsync(recordId);
        if (!result)
            return NotFound(ApiResponse<object>.Fail("ไม่พบข้อมูลม้วนหรือลบไม่สำเร็จ"));

        return Ok(ApiResponse<bool>.Ok(true, "ลบข้อมูลม้วนเรียบร้อยแล้ว"));
    }
}
