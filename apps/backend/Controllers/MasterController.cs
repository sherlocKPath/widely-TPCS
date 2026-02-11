using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/master")]
[Authorize]
public class MasterController : ControllerBase
{
    private readonly IMasterService _masterService;

    public MasterController(IMasterService masterService)
    {
        _masterService = masterService;
    }

    [HttpGet("job-statuses")]
    public async Task<IActionResult> GetJobStatuses([FromQuery] bool? isActive = null)
    {
        var result = await _masterService.GetJobStatusesAsync(isActive);
        return Ok(ApiResponse<object>.Ok(result));
    }
}
