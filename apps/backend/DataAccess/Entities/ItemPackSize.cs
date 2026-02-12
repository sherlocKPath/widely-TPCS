using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class ItemPackSize
{
    public Guid Id { get; set; }

    public string ProductCode { get; set; } = null!;

    public string? PackSizeCode { get; set; }

    public string? PackSizeDesc { get; set; }

    public int? Amount { get; set; }

    public virtual ICollection<DemoldItem> DemoldItems { get; set; } = new List<DemoldItem>();
}
