using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Common;

namespace TPCS.Api.Middleware;

public class SessionValidationMiddleware
{
    private readonly RequestDelegate _next;

    public SessionValidationMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, IUnitOfWork unitOfWork)
    {
        // Skip session check for non-authenticated requests or auth endpoints
        var path = context.Request.Path.Value?.ToLower() ?? "";
        if (path.Contains("/auth/login") || path.Contains("/swagger"))
        {
            await _next(context);
            return;
        }

        var jti = context.User.FindFirst(JwtRegisteredClaimNames.Jti)?.Value;
        if (jti == null)
        {
            // No JWT present — let [Authorize] handle it
            await _next(context);
            return;
        }

        var sessionRepo = unitOfWork.Repository<AppUserSession>();
        var session = await sessionRepo.Query()
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Jti == jti);

        if (session == null || session.IsActive != true)
        {
            context.Response.StatusCode = 401;
            context.Response.ContentType = "application/json";
            var response = ApiResponse<object>.Fail("session_revoked");
            var json = JsonSerializer.Serialize(response, new JsonSerializerOptions
            {
                PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            });
            await context.Response.WriteAsync(json);
            return;
        }

        await _next(context);
    }
}

public static class SessionValidationMiddlewareExtensions
{
    public static IApplicationBuilder UseSessionValidation(this IApplicationBuilder app)
        => app.UseMiddleware<SessionValidationMiddleware>();
}
