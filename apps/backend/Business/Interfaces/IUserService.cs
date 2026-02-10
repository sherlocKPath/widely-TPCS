using TPCS.Api.DTOs.User;

namespace TPCS.Api.Business.Interfaces;

public interface IUserService
{
    Task<List<UserListDto>> GetAllUsersAsync(string? search);
    Task<UserDetailDto> GetUserByIdAsync(Guid id);
    Task<UserListDto> CreateUserAsync(CreateUserRequest request);
    Task UpdateUserAsync(Guid id, UpdateUserRequest request);
    Task DeleteUserAsync(Guid id, Guid currentUserId);
    Task ChangePasswordAsync(Guid id, ChangePasswordRequest request);
    Task ResetLoginAttemptsAsync(Guid id);
}
