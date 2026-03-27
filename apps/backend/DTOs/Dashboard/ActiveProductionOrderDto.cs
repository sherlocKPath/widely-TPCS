namespace TPCS.Api.DTOs.Dashboard;

public class ActiveProductionOrderDto
{
    public Guid Id { get; set; }
    public string JobNo { get; set; } = "";
    public string ProductCode { get; set; } = "";
    public string? MaterialCode { get; set; }
    public DateOnly ProductionDate { get; set; }
    public string MachineCode { get; set; } = "";
    public string ShiftName { get; set; } = "";
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
}
