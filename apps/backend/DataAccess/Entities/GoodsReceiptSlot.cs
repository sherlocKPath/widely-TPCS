using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace TPCS.Api.DataAccess.Entities;

[Table("goods_receipt_slot")]
public class GoodsReceiptSlot
{
    [Key]
    [Column("id")]
    public Guid Id { get; set; }

    [Column("goods_receipt_item_id")]
    public Guid GoodsReceiptItemId { get; set; }

    [Column("slot_no")]
    public int SlotNo { get; set; }

    [Column("qty")]
    public int? Qty { get; set; }

    [ForeignKey("GoodsReceiptItemId")]
    public virtual GoodsReceiptItem? GoodsReceiptItem { get; set; }
}