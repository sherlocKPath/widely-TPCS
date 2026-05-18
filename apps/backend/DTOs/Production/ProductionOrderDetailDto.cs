namespace TPCS.Api.DTOs.Production;

public class ProductionOrderDetailDto
{
    public Guid Id { get; set; }
    public Guid? JobOrderId { get; set; }
    public string JobNo { get; set; } = "";
    public string ProductCode { get; set; } = "";
    public string? ProductName { get; set; }
    public string StatusCode { get; set; } = "";
    public string StatusName { get; set; } = "";
    public int MachineId { get; set; }
    public string MachineCode { get; set; } = "";
    public string MachineName { get; set; } = "";
    public DateOnly ProductionDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public int? ShiftId { get; set; }
    public string? Shift { get; set; }
    public decimal? Width { get; set; }
    public decimal? Length { get; set; }
    public decimal? Height { get; set; }
    public decimal? Thickness { get; set; }
    public string? Color { get; set; }
    public string? FilmCode { get; set; }
    public string? Remark { get; set; }
    public int OrderQty { get; set; }
    public string? MaterialCode { get; set; }
    public double? MolPiece { get; set; }
    public string Mode { get; set; } = "edit";
    public List<ProductionRecordDto> Records { get; set; } = [];
    public List<ProductionRollHeightDto> RollHeights { get; set; } = [];
}

public class ProductionRecordDto
{
    public Guid Id { get; set; }
    public int? Seq { get; set; }
    public string? LotNo { get; set; }
    public string? MaterialCode { get; set; }
    public DateOnly? MaterialProductionDate { get; set; }
    public decimal? RollQty { get; set; }
    public DateOnly? ProductionDate { get; set; }
    public string? Shift { get; set; }
    public decimal? Weight { get; set; }
    public decimal? ThicknessBeforeVac { get; set; }
    public decimal? ThicknessAfterVac { get; set; }
    public int? QtyA { get; set; }
    public int? QtyB { get; set; }
    public int? QtyDefect { get; set; }
    public bool? IsDemoldCompleted { get; set; }

    // QC flags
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

    public string? CreatedBy { get; set; }
    public DateTime? CreatedAt { get; set; }
    public string? UpdatedBy { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class ProductionRollHeightDto
{
    public Guid Id { get; set; }
    public int? IndexNo { get; set; }
    public decimal? Height { get; set; }
}
