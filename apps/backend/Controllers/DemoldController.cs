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

    public DemoldController(IDemoldService demoldService)
    {
        _demoldService = demoldService;
    }

    [HttpGet]
    public async Task<IActionResult> GetList([FromQuery] DemoldFilterRequest filter)
    {
        var result = await _demoldService.GetListAsync(filter);
        return Ok(ApiResponse<PaginatedResult<DemoldListDto>>.Ok(result));
    }
}
