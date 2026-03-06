namespace TPCS.Api.DTOs.Production;

public class MaterialRequisitionDetailDto
{
    public Guid JobOrderId { get; set; }
    public string JobNo { get; set; } = null!;
    public string ProductCode { get; set; } = null!;
    public string? MaterialCode { get; set; }
    public string ShortCode { get; set; } = null!;
    public string StatusCode { get; set; } = null!;
    public string StatusName { get; set; } = null!;
    public decimal OrderQty { get; set; }
    public DateOnly OrderDate { get; set; }

    // Mol Information (จาก vw_order)
    public string? MolCode { get; set; }
    public double? MolLenght { get; set; }
    public double? MolPiece { get; set; }

    // Material roll Information (จาก vw_order)
    public double? MatRollLenght { get; set; }
    public double? MatRollQty { get; set; }

    public string Mode { get; set; } = "create"; // "create" or "edit"
    public List<MaterialRequisitionItemDto> Items { get; set; } = [];
}
