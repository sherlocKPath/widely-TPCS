namespace TPCS.Api.DTOs.Shift;

public class ShiftListDto
{
    public int Id { get; set; }
    public string Name { get; set; } = null!;
    public string StartTime { get; set; } = null!;
    public string EndTime { get; set; } = null!;
    public bool IsActive { get; set; }
    public string? Description { get; set; }
}
