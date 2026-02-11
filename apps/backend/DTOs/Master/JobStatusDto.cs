namespace TPCS.Api.DTOs.Master;

public class JobStatusDto
{
    public string StatusCode { get; set; } = null!;
    public string StatusName { get; set; } = null!;
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; }
}
