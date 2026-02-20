namespace TPCS.Api.DTOs.Production;

public class CreateDemoldRequest
{
    public DateOnly DemoldDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
}
