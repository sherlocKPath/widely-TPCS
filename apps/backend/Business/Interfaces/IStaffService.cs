using TPCS.Api.DTOs.Staff;

namespace TPCS.Api.Business.Interfaces
{
    public interface IStaffService
    {
        Task<List<StaffListDto>> GetAllStaffAsync(string? search);
        Task<StaffListDto> CreateStaffAsync(CreateStaffRequest request);
        Task<StaffListDto> UpdateStaffAsync(Guid id, UpdateStaffRequest request);
        Task DeleteStaffAsync(Guid id);
    }
}
