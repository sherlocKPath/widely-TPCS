using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.PackSize;

namespace TPCS.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/pack-sizes")]
    public class PackSizeController : ControllerBase
    {
        private readonly IPackSizeService _packSizeService;

        public PackSizeController(IPackSizeService packSizeService)
        {
            _packSizeService = packSizeService;
        }

        [HttpGet("products")]
        public async Task<ActionResult<ApiResponse<List<ProductOptionDto>>>> GetProducts()
        {
            var result = await _packSizeService.GetProductsAsync();
            return Ok(ApiResponse<List<ProductOptionDto>>.Ok(result));
        }

        [HttpGet]
        public async Task<ActionResult<ApiResponse<List<PackSizeListDto>>>> GetAll(
            [FromQuery] string? productCode,
            [FromQuery] string? packSizeCode)
        {
            var result = await _packSizeService.GetAllAsync(productCode, packSizeCode);
            return Ok(ApiResponse<List<PackSizeListDto>>.Ok(result));
        }

        [HttpPost]
        public async Task<ActionResult<ApiResponse<PackSizeListDto>>> Create(
            [FromBody] CreatePackSizeRequest request)
        {
            try
            {
                var result = await _packSizeService.CreateAsync(request);
                return Ok(ApiResponse<PackSizeListDto>.Ok(result, "เพิ่ม Pack Size สำเร็จ"));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponse<PackSizeListDto>.Fail(ex.Message));
            }
        }

        [HttpPut("{id:guid}")]
        public async Task<ActionResult<ApiResponse<PackSizeListDto>>> Update(
            Guid id, [FromBody] UpdatePackSizeRequest request)
        {
            try
            {
                var result = await _packSizeService.UpdateAsync(id, request);
                return Ok(ApiResponse<PackSizeListDto>.Ok(result, "แก้ไขข้อมูล Pack Size สำเร็จ"));
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(ApiResponse<PackSizeListDto>.Fail(ex.Message));
            }
        }

        [HttpGet("{id:guid}/usages")]
        public async Task<ActionResult<ApiResponse<List<PackSizeUsageDto>>>> GetUsages(Guid id)
        {
            var result = await _packSizeService.GetUsagesAsync(id);
            return Ok(ApiResponse<List<PackSizeUsageDto>>.Ok(result));
        }

        [HttpDelete("{id:guid}")]
        public async Task<ActionResult<ApiResponse<object>>> Delete(Guid id)
        {
            try
            {
                await _packSizeService.DeleteAsync(id);
                return Ok(ApiResponse<object>.Ok(null!, "ลบ Pack Size สำเร็จ"));
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(ApiResponse<object>.Fail(ex.Message));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponse<object>.Fail(ex.Message));
            }
        }
    }
}
