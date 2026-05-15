namespace TPCS.Api.DTOs.Production;

public class SaveProductionRecordRequest
{
    public string? LotNo { get; set; }
    public string? MaterialCode { get; set; }
    public DateOnly? MaterialProductionDate { get; set; }
    public decimal? RollQty { get; set; }
    public int? Seq { get; set; }
    public DateOnly? ProductionDate { get; set; }
    public string? Shift { get; set; }
    public decimal? Weight { get; set; }
    public decimal? ThicknessBeforeVac { get; set; }
    public decimal? ThicknessAfterVac { get; set; }
    public int? QtyA { get; set; }
    public int? QtyB { get; set; }
    public int? QtyDefect { get; set; }
    public bool? IsBoxNoHole { get; set; }
    public bool? IsBoxNotFoldable { get; set; }
    public bool? IsBrittle { get; set; }
    public bool? IsSoft { get; set; }
    public bool? IsUnevenWidth { get; set; }
    public bool? IsWrinkled { get; set; }
    public bool? IsFoamStuck { get; set; }
    public bool? IsColorDefect { get; set; }
    public bool? IsFilmNotAdhered { get; set; }
    public bool? IsFilmWrinkled { get; set; }
    public bool? IsFilmMisaligned { get; set; }
    public bool? IsLidClosable { get; set; }
    public bool? IsForeignObject { get; set; }
    public string? DefectRemark { get; set; }
}
