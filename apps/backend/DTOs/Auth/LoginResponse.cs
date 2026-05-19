namespace TPCS.Api.DTOs.Auth;

public class LoginResponse
{
    public string? Token { get; set; }
    public UserDto? User { get; set; }
    public List<ModuleDto> Modules { get; set; } = [];
    public bool HasActiveSession { get; set; }
    public ActiveSessionDto? ActiveSession { get; set; }
}

public class ActiveSessionDto
{
    public string? DeviceInfo { get; set; }
    public string? IpAddress { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime LastActivityAt { get; set; }
}
