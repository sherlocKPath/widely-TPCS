using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Shift;

namespace TPCS.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/shifts")]
    public class ShiftController : ControllerBase
    {
        private readonly IShiftService _shiftService;

        public ShiftController(IShiftService shiftService)
        {
            _shiftService = shiftService;
        }

        [HttpGet]
        public async Task<ActionResult<ApiResponse<List<ShiftListDto>>>> GetAll(
            [FromQuery] string? search)
        {
            var result = await _shiftService.GetAllAsync(search);
            return Ok(ApiResponse<List<ShiftListDto>>.Ok(result));
        }

        [HttpPost]
        public async Task<ActionResult<ApiResponse<ShiftListDto>>> Create(
            [FromBody] CreateShiftRequest request)
        {
            try
            {
                var result = await _shiftService.CreateAsync(request);
                return Ok(ApiResponse<ShiftListDto>.Ok(result, "เพิ่มกะผลิตสำเร็จ"));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponse<ShiftListDto>.Fail(ex.Message));
            }
        }

        [HttpPut("{id:int}")]
        public async Task<ActionResult<ApiResponse<ShiftListDto>>> Update(
            int id, [FromBody] UpdateShiftRequest request)
        {
            try
            {
                var result = await _shiftService.UpdateAsync(id, request);
                return Ok(ApiResponse<ShiftListDto>.Ok(result, "แก้ไขข้อมูลกะผลิตสำเร็จ"));
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(ApiResponse<ShiftListDto>.Fail(ex.Message));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponse<ShiftListDto>.Fail(ex.Message));
            }
        }

        [HttpDelete("{id:int}")]
        public async Task<ActionResult<ApiResponse<object>>> Delete(int id)
        {
            try
            {
                await _shiftService.DeleteAsync(id);
                return Ok(ApiResponse<object>.Ok(null!, "ลบกะผลิตสำเร็จ"));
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
