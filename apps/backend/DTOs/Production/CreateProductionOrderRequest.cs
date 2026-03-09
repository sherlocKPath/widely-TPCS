namespace TPCS.Api.DTOs.Production;

public class CreateProductionOrderRequest
{
    public Guid JobOrderId { get; set; }
    public int? ShiftId { get; set; }
    public int MachineId { get; set; }
    public DateOnly? ProductionDate { get; set; }
}
