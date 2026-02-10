namespace TPCS.Api.DTOs.User;

public class UserListDto
{
    public Guid Id { get; set; }
    public string? Username { get; set; }
    public string RoleCode { get; set; } = null!;
    public string? RoleDescription { get; set; }
    public string? Fname { get; set; }
    public string? Lname { get; set; }
    public string? Email { get; set; }
    public bool IsActive { get; set; }
    public int LoginAttemptCount { get; set; }
}
