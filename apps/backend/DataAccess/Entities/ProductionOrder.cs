using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class ProductionOrder
{
    public Guid Id { get; set; }

    public DateOnly ProductionDate { get; set; }

    public Guid? JobOrderId { get; set; }

    public string? JobNo { get; set; }

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    public string? Shift { get; set; }

    public string MachineCode { get; set; } = null!;

    public decimal? Width { get; set; }

    public decimal? Length { get; set; }

    public decimal? Height { get; set; }

    public decimal? Thickness { get; set; }

    public string? Color { get; set; }

    public string? FilmCode { get; set; }

    public string? Remark { get; set; }

    public virtual JobOrder? JobOrder { get; set; }

    public virtual Machine MachineCodeNavigation { get; set; } = null!;

    public virtual ICollection<ProductionRecord> ProductionRecords { get; set; } = new List<ProductionRecord>();

    public virtual ICollection<ProductionRollHeight> ProductionRollHeights { get; set; } = new List<ProductionRollHeight>();
}
