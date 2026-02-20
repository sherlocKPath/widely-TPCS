using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Staff;

namespace TPCS.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class StaffController : ControllerBase
    {
        private readonly IStaffService _staffService;

        public StaffController(IStaffService staffService)
        {
            _staffService = staffService;
        }

        [HttpGet]
        public async Task<ActionResult<ApiResponse<List<StaffListDto>>>> GetAll(
            [FromQuery] string? search)
        {
            var staff = await _staffService.GetAllStaffAsync(search);
            return Ok(ApiResponse<List<StaffListDto>>.Ok(staff));
        }

        [HttpPost]
        public async Task<ActionResult<ApiResponse<StaffListDto>>> Create(
            [FromBody] CreateStaffRequest request)
        {
            try
            {
                var staff = await _staffService.CreateStaffAsync(request);
                return Ok(ApiResponse<StaffListDto>.Ok(staff, "เพิ่มพนักงานสำเร็จ"));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponse<StaffListDto>.Fail(ex.Message));
            }
        }

        [HttpPut("{id:guid}")]
        public async Task<ActionResult<ApiResponse<StaffListDto>>> Update(
            Guid id, [FromBody] UpdateStaffRequest request)
        {
            try
            {
                var staff = await _staffService.UpdateStaffAsync(id, request);
                return Ok(ApiResponse<StaffListDto>.Ok(staff, "แก้ไขข้อมูลพนักงานสำเร็จ"));
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(ApiResponse<StaffListDto>.Fail(ex.Message));
            }
        }

        [HttpDelete("{id:guid}")]
        public async Task<ActionResult<ApiResponse<object>>> Delete(Guid id)
        {
            try
            {
                await _staffService.DeleteStaffAsync(id);
                return Ok(ApiResponse<object>.Ok(null!, "ลบพนักงานสำเร็จ"));
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(ApiResponse<object>.Fail(ex.Message));
            }
        }
    }
}
