namespace TPCS.Api.DTOs.Production;

public class JobOrderDto
{
    public Guid Id { get; set; }
    public string JobNo { get; set; } = null!;
    public string ProductCode { get; set; } = null!;
    public string ShortCode { get; set; } = null!;
    public int Quantity { get; set; }
    public DateTime OrderDate { get; set; }
    public string StatusCode { get; set; } = null!;
    public string StatusName { get; set; } = null!;
    public bool HasMoldingRecord { get; set; }

    public decimal? RollCount { get; set; }
    public int? VacPieces { get; set; }
    public int? CutPieces { get; set; }
    public int? DemoldPieces { get; set; }
}
