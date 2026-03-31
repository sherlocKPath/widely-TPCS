namespace TPCS.Api.DTOs.PackSize;

public class PackSizeListDto
{
    public Guid Id { get; set; }
    public string ProductCode { get; set; } = null!;
    public string? ProductName { get; set; }
    public string? ProductShortName { get; set; }
    public string? PackSizeCode { get; set; }
    public string? PackSizeDesc { get; set; }
    public int? Amount { get; set; }
    public int? PackAmount { get; set; }
}
