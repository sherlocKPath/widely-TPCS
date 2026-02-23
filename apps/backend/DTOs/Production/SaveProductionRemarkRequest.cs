namespace TPCS.Api.DTOs.Production;

public class SaveProductionRemarkRequest
{
    public Guid ProductionOrderId { get; set; }
    public string? Remark { get; set; }
}
