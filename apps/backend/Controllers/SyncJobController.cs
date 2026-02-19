using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/production/sync-jobs")]
[Authorize]
public class SyncJobController : ControllerBase
{
    private readonly ISyncJobService _syncJobService;

    public SyncJobController(ISyncJobService syncJobService)
    {
        _syncJobService = syncJobService;
    }

    [HttpPost]
    public async Task<IActionResult> Sync()
    {
        var result = await _syncJobService.SyncAsync();
        return Ok(ApiResponse<SyncJobResultDto>.Ok(result, "Sync completed"));
    }
}
