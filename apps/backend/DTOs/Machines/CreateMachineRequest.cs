using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Machines;

public class CreateMachineRequest
{
    [Required]
    [MaxLength(20)]
    public string MachineCode { get; set; } = null!;

    [MaxLength(100)]
    public string? MachineName { get; set; }
}
