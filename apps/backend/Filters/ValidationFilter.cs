using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using TPCS.Api.DTOs.Common;

namespace TPCS.Api.Filters;

/// <summary>
/// Global action filter that intercepts ModelState validation errors and returns
/// a consistent ApiResponse envelope instead of ASP.NET Core's default ProblemDetails.
///
/// Registration: Program.cs → AddControllers(options => options.Filters.Add&lt;ValidationFilter&gt;())
/// Requires:     ApiBehaviorOptions.SuppressModelStateInvalidFilter = true
/// </summary>
public class ValidationFilter : IActionFilter
{
    public void OnActionExecuting(ActionExecutingContext context)
    {
        if (!context.ModelState.IsValid)
        {
            var errors = context.ModelState
                .Where(kv => kv.Value?.Errors.Count > 0)
                .SelectMany(kv => kv.Value!.Errors)
                .Select(e => string.IsNullOrWhiteSpace(e.ErrorMessage)
                    ? "ข้อมูลไม่ถูกต้อง"
                    : e.ErrorMessage)
                .ToList();

            context.Result = new BadRequestObjectResult(
                ApiResponse<object>.Fail("ข้อมูลไม่ถูกต้อง", errors));
        }
    }

    public void OnActionExecuted(ActionExecutedContext context) { }
}
