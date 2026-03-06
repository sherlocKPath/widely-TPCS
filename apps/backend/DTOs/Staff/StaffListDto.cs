namespace TPCS.Api.DTOs.Staff;

public class StaffListDto
{
    public Guid Id { get; set; }
    public string StaffName { get; set; } = null!;
    public bool IsActive { get; set; }
    public DateTime? CreatedAt { get; set; }
}
