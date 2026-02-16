namespace TPCS.Api.DTOs.Production;

public class MaterialRequisitionDetailDto
{
    public Guid JobOrderId { get; set; }
    public string JobNo { get; set; } = null!;
    public string ProductCode { get; set; } = null!;
    public string ShortCode { get; set; } = null!;
    public string StatusCode { get; set; } = null!;
    public string StatusName { get; set; } = null!;
    public decimal OrderQty { get; set; }
    public DateOnly OrderDate { get; set; }
    public List<MaterialRequisitionItemDto> Items { get; set; } = [];
}
