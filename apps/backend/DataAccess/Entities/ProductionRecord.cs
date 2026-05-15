using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class ProductionRecord
{
    public Guid Id { get; set; }

    public Guid ProductionOrderId { get; set; }

    public string? LotNo { get; set; }

    public string? MaterialCode { get; set; }

    public DateOnly? MaterialProductionDate { get; set; }

    public decimal? RollQty { get; set; }

    public int? Seq { get; set; }

    public DateOnly? ProductionDate { get; set; }

    public string? Shift { get; set; }

    public decimal? Weight { get; set; }

    public int? QtyA { get; set; }

    public int? QtyB { get; set; }

    public int? QtyDefect { get; set; }

    public bool? IsDemoldCompleted { get; set; }

    public decimal? ThicknessBeforeVac { get; set; }

    public decimal? ThicknessAfterVac { get; set; }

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

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual ProductionOrder ProductionOrder { get; set; } = null!;
}
