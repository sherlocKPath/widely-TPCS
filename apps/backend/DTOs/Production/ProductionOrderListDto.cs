namespace TPCS.Api.DTOs.Production;

public class ProductionOrderListDto
{
    public Guid Id { get; set; }
    public Guid JobOrderId { get; set; }
    public string JobNo { get; set; } = "";
    public string ProductCode { get; set; } = "";
    public int MachineId { get; set; }
    public string MachineCode { get; set; } = "";
    public string MachineName { get; set; } = "";
    public DateOnly ProductionDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public int? ShiftId { get; set; }
    public string? Shift { get; set; }
    public string? Color { get; set; }
    public string? FilmCode { get; set; }
    public string? Remark { get; set; }
    public decimal RollQtyTotal { get; set; }
}
