namespace TPCS.Api.DTOs.Production;

public class DemoldValidationDto
{
    public Guid JobOrderId { get; set; }
    public string? JobNo { get; set; }
    public int MoldingTotalQty { get; set; }
    public bool HasCutting { get; set; }
    public double? MolPiece { get; set; }
    public double ExistingDemoldPieces { get; set; }
    public double Limit => HasCutting && MolPiece.HasValue
        ? MoldingTotalQty * MolPiece.Value
        : MoldingTotalQty;
}
