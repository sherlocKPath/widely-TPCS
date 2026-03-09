namespace TPCS.Api.DTOs.Production;

public class ProductionOrderGroupDto
{
    public Guid JobOrderId { get; set; }
    public string JobNo { get; set; } = "";
    public string ProductCode { get; set; } = "";
    public string ShortCode { get; set; } = "";
    public string StatusCode { get; set; } = "";
    public string StatusName { get; set; } = "";
    public int OrderCount { get; set; }
    public List<ProductionOrderListDto> Orders { get; set; } = [];
}
