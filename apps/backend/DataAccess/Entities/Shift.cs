using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class Shift
{
    public int Id { get; set; }

    public string Name { get; set; } = null!;

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    public bool? IsActive { get; set; }

    public string? Description { get; set; }

    public DateTime CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual ICollection<Cutting> Cuttings { get; set; } = new List<Cutting>();

    public virtual ICollection<Demold> Demolds { get; set; } = new List<Demold>();

    public virtual ICollection<ProductionOrder> ProductionOrders { get; set; } = new List<ProductionOrder>();
}
