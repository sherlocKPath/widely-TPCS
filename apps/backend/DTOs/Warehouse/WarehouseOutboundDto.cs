using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Warehouse;

// --- Filter ---
public class WarehouseOutboundFilterRequest : PaginationRequest
{
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
}

// --- Summary List ---
public class WarehouseOutboundSummaryDto
{
    public Guid Id { get; set; }
    public DateTime Date { get; set; }
    public int ProductCount { get; set; }
    public int JobCount { get; set; }
    public int TotalBoxes { get; set; }
    public int TotalPcs { get; set; }
}

// --- Detail ---
public class WarehouseOutboundDetailDto
{
    public Guid Id { get; set; }
    public DateTime Date { get; set; }
    public string? Remark { get; set; }
    public List<WarehouseOutboundDetailItemDto> Items { get; set; } = new();
}

public class WarehouseOutboundDetailItemDto
{
    public Guid Id { get; set; }
    public required string ProductCode { get; set; }
    public Guid? JobOrderId { get; set; }
    public string? JobNo { get; set; }
    public string? Location { get; set; }
    public int? QtyPerBox { get; set; }
    public int? TotalQty { get; set; }
    public int? PieceQty { get; set; }
    public string? Remark { get; set; }
}

// --- Save Request ---
public class WarehouseOutboundSaveRequest : IValidatableObject
{
    public Guid? Id { get; set; } // ถ้ามี ID = Update, ไม่มี = Create

    public DateTime IssueDate { get; set; }

    [MaxLength(500, ErrorMessage = "หมายเหตุต้องไม่เกิน 500 ตัวอักษร")]
    public string? Remark { get; set; }

    [Required(ErrorMessage = "กรุณาระบุรายการสินค้า")]
    public List<WarehouseOutboundSaveItemDto> Items { get; set; } = new();

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Items == null || Items.Count == 0)
            yield return new ValidationResult(
                "ต้องมีรายการสินค้าอย่างน้อย 1 รายการ",
                new[] { nameof(Items) });
    }
}

public class WarehouseOutboundSaveItemDto
{
    public Guid? Id { get; set; }

    [Required(ErrorMessage = "กรุณาระบุรหัสสินค้า")]
    [MaxLength(50, ErrorMessage = "รหัสสินค้าต้องไม่เกิน 50 ตัวอักษร")]
    public string ProductCode { get; set; } = null!;

    public Guid? JobOrderId { get; set; }

    [MaxLength(100, ErrorMessage = "ตำแหน่งจัดเก็บต้องไม่เกิน 100 ตัวอักษร")]
    public string? Location { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "จำนวนต่อกล่องต้องมากกว่า 0")]
    public int QtyPerBox { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "จำนวนกล่องต้องมากกว่า 0")]
    public int TotalQty { get; set; }

    [Range(0, int.MaxValue, ErrorMessage = "จำนวนชิ้นต้องไม่ติดลบ")]
    public int? PieceQty { get; set; }

    [MaxLength(500)]
    public string? Remark { get; set; }
}
