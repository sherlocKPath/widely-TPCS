using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class GoodsReceiptItem
{
    public Guid Id { get; set; }

    public Guid GoodsReceiptId { get; set; }

    public string ProductCode { get; set; } = null!;

    public Guid? JobOrderId { get; set; }

    public Guid? ItemPackId { get; set; }

    public string? Location { get; set; }

    public int? TotalQty { get; set; }

    public int? RemainderQty { get; set; }

    public int? QtyPerBox { get; set; }

    public int? PieceQty { get; set; }

    public string? Remark { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual GoodsReceipt GoodsReceipt { get; set; } = null!;

    public virtual ICollection<GoodsReceiptSlot> GoodsReceiptSlots { get; set; } = new List<GoodsReceiptSlot>();

    public virtual ItemPackSize? ItemPack { get; set; }

    public virtual JobOrder? JobOrder { get; set; }
}
