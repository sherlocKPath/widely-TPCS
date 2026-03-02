using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class ProductionOrder
{
    public Guid Id { get; set; }

    public Guid? JobOrderId { get; set; }

    public DateOnly ProductionDate { get; set; }

    public DateOnly KeyDate { get; set; }

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    public int? ShiftId { get; set; }

    public int MachineId { get; set; }

    public decimal? Width { get; set; }

    public decimal? Length { get; set; }

    public decimal? Height { get; set; }

    public decimal? Thickness { get; set; }

    public string? Color { get; set; }

    public string? FilmCode { get; set; }

    public string? Remark { get; set; }

    public virtual JobOrder? JobOrder { get; set; }

    public virtual Machine Machine { get; set; } = null!;

    public virtual ICollection<ProductionRecord> ProductionRecords { get; set; } = new List<ProductionRecord>();

    public virtual ICollection<ProductionRollHeight> ProductionRollHeights { get; set; } = new List<ProductionRollHeight>();

    public virtual Shift? Shift { get; set; }
}
