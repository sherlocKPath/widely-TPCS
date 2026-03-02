using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Production;

public class CreateDemoldRequest : IValidatableObject
{
    public DateOnly DemoldDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }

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

        if (StartTime == TimeOnly.MinValue)
            yield return new ValidationResult(
                "กรุณาระบุเวลาเริ่ม",
                new[] { nameof(StartTime) });

        if (EndTime == TimeOnly.MinValue)
            yield return new ValidationResult(
                "กรุณาระบุเวลาสิ้นสุด",
                new[] { nameof(EndTime) });

        if (StartTime != TimeOnly.MinValue && EndTime != TimeOnly.MinValue && EndTime <= StartTime)
            yield return new ValidationResult(
                "เวลาสิ้นสุดต้องมากกว่าเวลาเริ่ม",
                new[] { nameof(EndTime) });
    }
}
