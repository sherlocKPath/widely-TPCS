using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Machines;

namespace TPCS.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/machines")]
    public class MachinesController : ControllerBase
    {
        private readonly IMachinesService _machinesService;

        public MachinesController(IMachinesService machinesService)
        {
            _machinesService = machinesService;
        }

        [HttpGet]
        public async Task<ActionResult<ApiResponse<List<MachineListDto>>>> GetAll(
            [FromQuery] string? search)
        {
            var machines = await _machinesService.GetAllMachinesAsync(search);
            return Ok(ApiResponse<List<MachineListDto>>.Ok(machines));
        }

        [HttpPost]
        public async Task<ActionResult<ApiResponse<MachineListDto>>> Create(
            [FromBody] CreateMachineRequest request)
        {
            try
            {
                var machine = await _machinesService.CreateMachineAsync(request);
                return Ok(ApiResponse<MachineListDto>.Ok(machine, "เพิ่มเครื่องจักรสำเร็จ"));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponse<MachineListDto>.Fail(ex.Message));
            }
        }

        [HttpPut("{machineCode}")]
        public async Task<ActionResult<ApiResponse<MachineListDto>>> Update(
            string machineCode, [FromBody] UpdateMachineRequest request)
        {
            try
            {
                var machine = await _machinesService.UpdateMachineAsync(machineCode, request);
                return Ok(ApiResponse<MachineListDto>.Ok(machine, "แก้ไขข้อมูลเครื่องจักรสำเร็จ"));
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(ApiResponse<MachineListDto>.Fail(ex.Message));
            }
        }

        [HttpDelete("{machineCode}")]
        public async Task<ActionResult<ApiResponse<object>>> Delete(string machineCode)
        {
            try
            {
                await _machinesService.DeleteMachineAsync(machineCode);
                return Ok(ApiResponse<object>.Ok(null!, "ลบเครื่องจักรสำเร็จ"));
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
