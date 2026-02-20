using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Machines;

public class UpdateMachineRequest
{
    [MaxLength(100)]
    public string? MachineName { get; set; }
}
