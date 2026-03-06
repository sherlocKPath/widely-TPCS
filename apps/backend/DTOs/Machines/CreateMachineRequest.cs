using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Machines;

public class CreateMachineRequest
{
    [Required]
    [MaxLength(20)]
    public string MachineCode { get; set; } = null!;

    [MaxLength(100)]
    public string? MachineName { get; set; }

    [MaxLength(100)]
    public string? MachineType { get; set; }

    [MaxLength(255)]
    public string? Description { get; set; }

    public bool IsActive { get; set; } = true;
}
