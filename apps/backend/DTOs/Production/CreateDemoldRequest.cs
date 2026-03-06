using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Production;

public class CreateDemoldRequest : IValidatableObject
{
    public DateOnly DemoldDate { get; set; }
    public int ShiftId { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (DemoldDate == DateOnly.MinValue)
            yield return new ValidationResult(
                "กรุณาระบุวันที่แกะ",
                new[] { nameof(DemoldDate) });

        if (DemoldDate != DateOnly.MinValue && DemoldDate > DateOnly.FromDateTime(DateTime.Today))
            yield return new ValidationResult(
                "วันที่แกะไม่สามารถเป็นวันในอนาคตได้",
                new[] { nameof(DemoldDate) });

        if (ShiftId <= 0)
            yield return new ValidationResult(
                "กรุณาเลือกกะผลิต",
                new[] { nameof(ShiftId) });
    }
}
