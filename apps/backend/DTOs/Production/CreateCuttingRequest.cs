namespace TPCS.Api.DTOs.Production;

public class CreateCuttingRequest
{
    public DateOnly CuttingDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
}

public class CreateCuttingResponse
{
    public Guid Id { get; set; }
}
