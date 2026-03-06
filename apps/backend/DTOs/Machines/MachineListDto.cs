namespace TPCS.Api.DTOs.Machines;

public class MachineListDto
{
    public int Id { get; set; }
    public string MachineCode { get; set; } = null!;
    public string? MachineName { get; set; }
    public string? MachineType { get; set; }
    public bool IsActive { get; set; }
    public string? Description { get; set; }
}
