namespace TPCS.Api.DTOs.Production;

public class SaveProductionRollHeightRequest
{
    public Guid ProductionOrderId { get; set; }
    public List<ProductionRollHeightItemDto> Heights { get; set; } = new();
}

public class ProductionRollHeightItemDto
{
    public int IndexNo { get; set; }
    public decimal Height { get; set; }
}
