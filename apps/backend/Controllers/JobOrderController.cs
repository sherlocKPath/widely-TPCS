using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/production/job-orders")]
[Authorize]
public class JobOrderController : ControllerBase
{
    private readonly IJobOrderService _jobOrderService;

    public JobOrderController(IJobOrderService jobOrderService)
    {
        _jobOrderService = jobOrderService;
    }

    [HttpGet]
    public async Task<IActionResult> GetJobOrders([FromQuery] JobOrderFilterRequest filter)
    {
        var result = await _jobOrderService.GetJobOrdersAsync(filter);
        return Ok(ApiResponse<PaginatedResult<JobOrderDto>>.Ok(result));
    }

    [HttpGet("{id:guid}/vac-records")]
    public async Task<IActionResult> GetVacRecords(Guid id)
    {
        var result = await _jobOrderService.GetVacRecordsAsync(id);
        return Ok(ApiResponse<List<VacRecordDto>>.Ok(result));
    }

    [HttpGet("{id:guid}/cut-records")]
    public async Task<IActionResult> GetCutRecords(Guid id)
    {
        var result = await _jobOrderService.GetCutRecordsAsync(id);
        return Ok(ApiResponse<List<CutRecordDto>>.Ok(result));
    }

    [HttpGet("{id:guid}/demold-records")]
    public async Task<IActionResult> GetDemoldRecords(Guid id)
    {
        var result = await _jobOrderService.GetDemoldRecordsAsync(id);
        return Ok(ApiResponse<List<DemoldRecordDto>>.Ok(result));
    }
}
