namespace TPCS.Api.DTOs.Auth;

public class LoginResponse
{
    public string Token { get; set; } = null!;
    public UserDto User { get; set; } = null!;
    public List<ModuleDto> Modules { get; set; } = [];
}
