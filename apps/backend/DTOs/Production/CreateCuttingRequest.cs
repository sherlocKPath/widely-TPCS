using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Production;

public class CreateCuttingRequest : IValidatableObject
{
    public DateOnly CuttingDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }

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

public class CreateCuttingResponse
{
    public Guid Id { get; set; }
}
