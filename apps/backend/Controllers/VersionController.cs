using System.Reflection;
using Microsoft.AspNetCore.Mvc;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class VersionController : ControllerBase
{
    [HttpGet]
    public IActionResult Get()
    {
        var informationalVersion = Assembly.GetExecutingAssembly()
            .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion
            ?? Assembly.GetExecutingAssembly().GetName().Version?.ToString()
            ?? "unknown";

        // Strip the "+commithash" suffix added by .NET build
        var version = informationalVersion.Split('+')[0];

        return Ok(new { version });
    }
}
