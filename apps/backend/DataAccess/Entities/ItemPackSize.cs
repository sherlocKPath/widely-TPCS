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

    public int? PackAmount { get; set; }

    public sbyte IsActive { get; set; }

    public string? Description { get; set; }

    public DateTime CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual ICollection<DemoldItem> DemoldItems { get; set; } = new List<DemoldItem>();

    public virtual ICollection<GoodsReceiptItem> GoodsReceiptItems { get; set; } = new List<GoodsReceiptItem>();
}
