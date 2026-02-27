namespace TPCS.Api.DTOs.Master;

public class ProductLookupDto
{
    public string ProductCode { get; set; } = null!;
    public string ProductName { get; set; } = null!;
    public string? ShortName { get; set; }
}
