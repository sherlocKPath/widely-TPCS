namespace TPCS.Api.DTOs.Auth;

public class UserDto
{
    public Guid Id { get; set; }
    public string? Username { get; set; }
    public string? Title { get; set; }
    public string? Fname { get; set; }
    public string? Lname { get; set; }
    public string? Email { get; set; }
    public string RoleCode { get; set; } = null!;
    public string? RoleDescription { get; set; }
}
