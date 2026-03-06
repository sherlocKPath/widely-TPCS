using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class ProductionRollHeight
{
    public Guid Id { get; set; }

    public Guid ProductionOrderId { get; set; }

    public int? IndexNo { get; set; }

    public decimal? Height { get; set; }

    public virtual ProductionOrder ProductionOrder { get; set; } = null!;
}
