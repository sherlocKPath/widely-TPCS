namespace TPCS.Api.DTOs.Production;

public class MoldingTotalDto
{
    public Guid JobOrderId { get; set; }
    public string? JobNo { get; set; }
    public int TotalQtyA { get; set; }
    public int TotalQtyB { get; set; }
    public int TotalQty => TotalQtyA + TotalQtyB;
    public List<CuttingByDateDto> ExistingCuttingByDate { get; set; } = new();
    public int ExistingCuttingTotal => ExistingCuttingByDate.Sum(x => x.Total);
}

public class CuttingByDateDto
{
    public DateOnly Date { get; set; }
    public int Total { get; set; }
}
