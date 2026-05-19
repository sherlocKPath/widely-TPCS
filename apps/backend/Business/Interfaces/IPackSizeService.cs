using TPCS.Api.DTOs.PackSize;

namespace TPCS.Api.Business.Interfaces
{
    public interface IPackSizeService
    {
        Task<List<ProductOptionDto>> GetProductsAsync();
        Task<List<PackSizeListDto>> GetAllAsync(string? productCode, string? packSizeCode);
        Task<PackSizeListDto> CreateAsync(CreatePackSizeRequest request);
        Task<PackSizeListDto> UpdateAsync(Guid id, UpdatePackSizeRequest request);
        Task DeleteAsync(Guid id);
        Task<List<PackSizeUsageDto>> GetUsagesAsync(Guid id);
    }
}
