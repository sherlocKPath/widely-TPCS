using TPCS.Api.DTOs.Machines;

namespace TPCS.Api.Business.Interfaces
{
    public interface IMachinesService
    {
        List<MachineTypeOption> GetMachineTypes();
        Task<List<MachineListDto>> GetAllMachinesAsync(string? search);
        Task<MachineListDto> CreateMachineAsync(CreateMachineRequest request);
        Task<MachineListDto> UpdateMachineAsync(int id, UpdateMachineRequest request);
        Task DeleteMachineAsync(int id);
    }
}
