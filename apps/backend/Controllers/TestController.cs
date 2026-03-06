using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DTOs.Common;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/test")]
public class TestController : ControllerBase
{
    private readonly ThepvimolDbContext _thepvimolDb;
    private readonly AppDbContext _appDb;

    public TestController(ThepvimolDbContext thepvimolDb, AppDbContext appDb)
    {
        _thepvimolDb = thepvimolDb;
        _appDb = appDb;
    }

    /// <summary>
    /// ทดสอบการเชื่อมต่อกับ TPCS DB server (192.168.1.63)
    /// </summary>
    [HttpGet("tpcs-connection")]
    public async Task<IActionResult> TestTpcsConnection()
    {
        try
        {
            var canConnect = await _appDb.Database.CanConnectAsync();

            if (canConnect)
            {
                return Ok(ApiResponse<object>.Ok(
                    new { Status = "Connected", Server = "192.168.1.63", Database = "tpcs" },
                    "เชื่อมต่อ TPCS DB server สำเร็จ"
                ));
            }

            return Ok(ApiResponse<object>.Fail("ไม่สามารถเชื่อมต่อ TPCS DB server ได้"));
        }
        catch (Exception ex)
        {
            return Ok(ApiResponse<object>.Fail($"เชื่อมต่อล้มเหลว: {ex.Message}"));
        }
    }

    /// <summary>
    /// ทดสอบการเชื่อมต่อกับ remote DB server (192.168.1.50)
    /// </summary>
    [HttpGet("thepvimol-connection")]
    public async Task<IActionResult> TestConnection()
    {
        try
        {
            var canConnect = await _thepvimolDb.Database.CanConnectAsync();

            if (canConnect)
            {
                return Ok(ApiResponse<object>.Ok(
                    new { Status = "Connected", Server = "192.168.1.50", Database = "thepvimol" },
                    "เชื่อมต่อ remote DB server สำเร็จ"
                ));
            }

            return Ok(ApiResponse<object>.Fail("ไม่สามารถเชื่อมต่อ remote DB server ได้"));
        }
        catch (Exception ex)
        {
            return Ok(ApiResponse<object>.Fail($"เชื่อมต่อล้มเหลว: {ex.Message}"));
        }
    }

    /// <summary>
    /// ดึงข้อมูล vw_order จาก remote server (จำกัด 10 รายการ)
    /// </summary>
    [HttpGet("vw-orders")]
    public async Task<IActionResult> TestVwOrders()
    {
        try
        {
            var orders = await _thepvimolDb.VwOrders
                .Take(10)
                .ToListAsync();

            return Ok(ApiResponse<object>.Ok(
                new { TotalFetched = orders.Count, Data = orders },
                $"ดึงข้อมูล vw_order ได้ {orders.Count} รายการ"
            ));
        }
        catch (Exception ex)
        {
            return Ok(ApiResponse<object>.Fail($"ดึงข้อมูลล้มเหลว: {ex.Message}"));
        }
    }
}
