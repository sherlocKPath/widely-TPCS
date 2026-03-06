using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Production;

public class CreateCuttingRequest : IValidatableObject
{
    public DateOnly CuttingDate { get; set; }
    public int ShiftId { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (CuttingDate == DateOnly.MinValue)
            yield return new ValidationResult(
                "กรุณาระบุวันที่ตัด",
                new[] { nameof(CuttingDate) });

        if (CuttingDate != DateOnly.MinValue && CuttingDate > DateOnly.FromDateTime(DateTime.Today))
            yield return new ValidationResult(
                "วันที่ตัดไม่สามารถเป็นวันในอนาคตได้",
                new[] { nameof(CuttingDate) });

        if (ShiftId <= 0)
            yield return new ValidationResult(
                "กรุณาเลือกกะผลิต",
                new[] { nameof(ShiftId) });
    }
}

public class CreateCuttingResponse
{
    public Guid Id { get; set; }
}
