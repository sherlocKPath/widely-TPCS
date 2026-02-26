using TPCS.Api.DTOs.Shift;

namespace TPCS.Api.Business.Interfaces;

public interface IShiftService
{
    Task<List<ShiftListDto>> GetAllAsync(string? search);
    Task<ShiftListDto> CreateAsync(CreateShiftRequest request);
    Task<ShiftListDto> UpdateAsync(int id, UpdateShiftRequest request);
    Task DeleteAsync(int id);
}
