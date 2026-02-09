using TPCS.Api.DTOs.Auth;

namespace TPCS.Api.Business.Interfaces;

public interface IAuthService
{
    Task<LoginResponse?> LoginAsync(LoginRequest request);
    Task<LoginResponse?> GetCurrentUserAsync(Guid userId);
}
