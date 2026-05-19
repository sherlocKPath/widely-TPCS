namespace TPCS.Api.DTOs.Production;

public class VacRecordDto
{
    public DateTime? ProductionDate { get; set; }
    public string? MachineCode { get; set; }
    public string? MaterialCode { get; set; }
    public string? LotNo { get; set; }
    public DateTime? MaterialProductionDate { get; set; }
    public decimal? RollQty { get; set; }
    public decimal? Weight { get; set; }
    public int? QtyA { get; set; }
    public int? QtyB { get; set; }
    public int? QtyDefect { get; set; }
}
