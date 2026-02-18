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
}
