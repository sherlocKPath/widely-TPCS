namespace TPCS.Api.DTOs.Production;

public class UpdateProductionDetailsRequest
{
    // Production Details
    public DateOnly ProductionDate { get; set; }
    public string MachineCode { get; set; } = "";
    public string? Shift { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }

    // Quality Standards
    public string? FilmCode { get; set; }
    public decimal? Width { get; set; }
    public decimal? Length { get; set; }
    public decimal? Height { get; set; }
    public decimal? Thickness { get; set; }
    public string? Color { get; set; }
}
