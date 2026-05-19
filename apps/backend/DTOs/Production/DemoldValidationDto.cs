namespace TPCS.Api.DTOs.Production;

public class DemoldValidationDto
{
    public Guid JobOrderId { get; set; }
    public string? JobNo { get; set; }
    public int MoldingTotalQty { get; set; }
    public bool HasCutting { get; set; }
    public double? MolPiece { get; set; }
    public List<DemoldByDateDto> ExistingDemoldByDate { get; set; } = new();
    public double ExistingDemoldPieces => ExistingDemoldByDate.Sum(x => x.Pieces);
    public double Limit => MolPiece.HasValue
        ? MoldingTotalQty * MolPiece.Value
        : MoldingTotalQty;
}

public class DemoldByDateDto
{
    public DateOnly Date { get; set; }
    public double Pieces { get; set; }
}
