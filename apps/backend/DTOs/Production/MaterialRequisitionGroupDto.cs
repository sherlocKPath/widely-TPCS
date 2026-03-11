namespace TPCS.Api.DTOs.Production;

public class MaterialRequisitionGroupDto
{
    public Guid JobOrderId { get; set; }
    public string JobNo { get; set; } = null!;
    public string ProductCode { get; set; } = null!;
    public string ShortCode { get; set; } = null!;
    public string StatusCode { get; set; } = null!;
    public string StatusName { get; set; } = null!;
    public int ItemCount { get; set; }
    public decimal TotalAmount { get; set; }
    public List<MaterialRequisitionItemDto> Items { get; set; } = [];
}
