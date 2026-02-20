using TPCS.Api.DTOs.Machines;

namespace TPCS.Api.Business.Interfaces
{
    public interface IMachinesService
    {
        Task<List<MachineListDto>> GetAllMachinesAsync(string? search);
        Task<MachineListDto> CreateMachineAsync(CreateMachineRequest request);
        Task<MachineListDto> UpdateMachineAsync(string machineCode, UpdateMachineRequest request);
        Task DeleteMachineAsync(string machineCode);
    }
}
