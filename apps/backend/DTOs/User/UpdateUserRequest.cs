namespace TPCS.Api.DTOs.User;

public class UpdateUserRequest
{
    public string? Fname { get; set; }
    public string? Lname { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? RoleCode { get; set; }
    public bool? IsActive { get; set; }
}
