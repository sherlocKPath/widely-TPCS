using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class GoodsReceiptSlot
{
    public Guid Id { get; set; }

    public Guid GoodsReceiptItemId { get; set; }

    public int SlotNo { get; set; }

    public int? Qty { get; set; }

    public virtual GoodsReceiptItem GoodsReceiptItem { get; set; } = null!;
}
