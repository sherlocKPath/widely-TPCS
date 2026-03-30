using TPCS.Api.DTOs.Auth;

namespace TPCS.Api.Business.Interfaces;

public interface IAuthService
{
    Task<LoginResponse?> LoginAsync(LoginRequest request, string? ipAddress = null, string? userAgent = null);
    Task<LoginResponse?> GetCurrentUserAsync(Guid userId, string jti);
    Task LogoutAsync(Guid userId, string jti);
    Task HeartbeatAsync(string jti);
}
