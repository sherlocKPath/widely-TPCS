namespace TPCS.Api.DTOs.Master;

public class ShiftLookupDto
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
}
