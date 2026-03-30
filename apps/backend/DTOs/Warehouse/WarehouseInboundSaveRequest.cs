using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Warehouse;

public class WarehouseInboundSaveRequest : IValidatableObject
{
    public Guid? Id { get; set; } // ถ้ามี ID = Update, ไม่มี = Create

    public DateTime ReceiptDate { get; set; }

    [MaxLength(500, ErrorMessage = "หมายเหตุต้องไม่เกิน 500 ตัวอักษร")]
    public string? Remark { get; set; }

    [Required(ErrorMessage = "กรุณาระบุรายการสินค้า")]
    public List<WarehouseInboundSaveItemDto> Items { get; set; } = new();

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Items == null || Items.Count == 0)
            yield return new ValidationResult(
                "ต้องมีรายการสินค้าอย่างน้อย 1 รายการ",
                new[] { nameof(Items) });
    }
}

public class WarehouseInboundSaveItemDto
{
    public Guid? Id { get; set; } // ถ้ามี ID = Update Item

    [Required(ErrorMessage = "กรุณาระบุรหัสสินค้า")]
    [MaxLength(50, ErrorMessage = "รหัสสินค้าต้องไม่เกิน 50 ตัวอักษร")]
    public string ProductCode { get; set; } = null!;

    public Guid? JobOrderId { get; set; }

    public Guid? ItemPackId { get; set; }

    [Required(ErrorMessage = "กรุณาระบุตำแหน่งจัดเก็บ")]
    [MaxLength(100, ErrorMessage = "ตำแหน่งจัดเก็บต้องไม่เกิน 100 ตัวอักษร")]
    public string Location { get; set; } = null!;

    [Range(1, int.MaxValue, ErrorMessage = "จำนวนต่อกล่องต้องมากกว่า 0")]
    public int QtyPerBox { get; set; }

    [Range(0, int.MaxValue, ErrorMessage = "จำนวนที่เหลือต้องไม่ติดลบ")]
    public int? RemainderQty { get; set; }

    public List<int?> Slots { get; set; } = new(); // Array 17 slots
}
