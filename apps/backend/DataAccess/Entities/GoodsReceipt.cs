using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class GoodsReceipt
{
    public Guid Id { get; set; }

    public DateOnly ReceiptDate { get; set; }

    public string? Remark { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual ICollection<GoodsReceiptItem> GoodsReceiptItems { get; set; } = new List<GoodsReceiptItem>();
}
