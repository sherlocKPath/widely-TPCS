using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.PackSize;

namespace TPCS.Api.Business.Services
{
    public class PackSizeService : IPackSizeService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly ThepvimolDbContext _thepvimolDb;

        public PackSizeService(IUnitOfWork unitOfWork, ThepvimolDbContext thepvimolDb)
        {
            _unitOfWork = unitOfWork;
            _thepvimolDb = thepvimolDb;
        }

        public async Task<List<ProductOptionDto>> GetProductsAsync()
        {
            return await _thepvimolDb.VwProducts
                .OrderBy(p => p.ProductCode)
                .Select(p => new ProductOptionDto
                {
                    ProductCode = p.ProductCode,
                    ProductName = p.ProductName,
                    ProductShortName = p.ProductShortName,
                })
                .ToListAsync();
        }

        public async Task<List<PackSizeListDto>> GetAllAsync(string? productCode, string? packSizeCode)
        {
            IQueryable<ItemPackSize> query = _unitOfWork.Repository<ItemPackSize>().Query();

            if (!string.IsNullOrWhiteSpace(productCode))
            {
                var term = productCode.Trim().ToLower();
                query = query.Where(p => p.ProductCode.ToLower().Contains(term));
            }

            if (!string.IsNullOrWhiteSpace(packSizeCode))
            {
                var term = packSizeCode.Trim().ToLower();
                query = query.Where(p =>
                    (p.PackSizeCode != null && p.PackSizeCode.ToLower().Contains(term)) ||
                    (p.PackSizeDesc != null && p.PackSizeDesc.ToLower().Contains(term)));
            }

            var items = await query
                .OrderBy(p => p.ProductCode)
                .ThenBy(p => p.PackSizeCode)
                .ToListAsync();

            var productCodes = items.Select(p => p.ProductCode).Distinct().ToList();
            var productLookup = await _thepvimolDb.VwProducts
                .Where(p => productCodes.Contains(p.ProductCode))
                .ToDictionaryAsync(p => p.ProductCode, p => new { p.ProductName, p.ProductShortName });

            return items.Select(p =>
            {
                productLookup.TryGetValue(p.ProductCode, out var prod);
                return new PackSizeListDto
                {
                    Id = p.Id,
                    ProductCode = p.ProductCode,
                    ProductName = prod?.ProductName,
                    ProductShortName = prod?.ProductShortName,
                    PackSizeCode = p.PackSizeCode,
                    PackSizeDesc = p.PackSizeDesc,
                    Amount = p.Amount,
                    PackAmount = p.PackAmount,
                };
            }).ToList();
        }

        public async Task<PackSizeListDto> CreateAsync(CreatePackSizeRequest request)
        {
            var repo = _unitOfWork.Repository<ItemPackSize>();
            var productCode = request.ProductCode.Trim().ToUpper();
            var packSizeCode = request.PackSizeCode?.Trim();

            // Validate product exists
            var productExists = await _thepvimolDb.VwProducts
                .AnyAsync(p => p.ProductCode == productCode);
            if (!productExists)
                throw new InvalidOperationException("ไม่พบรหัสสินค้านี้ในระบบ");

            if (!string.IsNullOrEmpty(packSizeCode))
            {
                var duplicate = await repo.Query()
                    .AnyAsync(p =>
                        p.ProductCode == productCode &&
                        p.PackSizeCode != null &&
                        p.PackSizeCode.ToLower() == packSizeCode.ToLower());

                if (duplicate)
                    throw new InvalidOperationException("รหัส Pack Size นี้มีอยู่ในระบบแล้วสำหรับสินค้านี้");
            }

            var entity = new ItemPackSize
            {
                Id = Guid.NewGuid(),
                ProductCode = productCode,
                PackSizeCode = packSizeCode,
                PackSizeDesc = request.PackSizeDesc?.Trim(),
                Amount = request.Amount,
                PackAmount = request.PackAmount,
            };

            await repo.AddAsync(entity);
            await _unitOfWork.SaveChangesAsync();

            var product = await _thepvimolDb.VwProducts.FirstOrDefaultAsync(p => p.ProductCode == productCode);
            return new PackSizeListDto
            {
                Id = entity.Id,
                ProductCode = entity.ProductCode,
                ProductName = product?.ProductName,
                ProductShortName = product?.ProductShortName,
                PackSizeCode = entity.PackSizeCode,
                PackSizeDesc = entity.PackSizeDesc,
                Amount = entity.Amount,
            };
        }

        public async Task<PackSizeListDto> UpdateAsync(Guid id, UpdatePackSizeRequest request)
        {
            var repo = _unitOfWork.Repository<ItemPackSize>();
            var entity = await repo.GetByIdAsync(id)
                ?? throw new KeyNotFoundException("ไม่พบข้อมูล Pack Size");

            if (request.PackSizeCode != null)
                entity.PackSizeCode = request.PackSizeCode.Trim();

            if (request.PackSizeDesc != null)
                entity.PackSizeDesc = request.PackSizeDesc.Trim();

            if (request.Amount.HasValue)
                entity.Amount = request.Amount.Value;

            if (request.PackAmount.HasValue)
                entity.PackAmount = request.PackAmount.Value;

            repo.Update(entity);
            await _unitOfWork.SaveChangesAsync();

            var product = await _thepvimolDb.VwProducts.FirstOrDefaultAsync(p => p.ProductCode == entity.ProductCode);
            return new PackSizeListDto
            {
                Id = entity.Id,
                ProductCode = entity.ProductCode,
                ProductName = product?.ProductName,
                ProductShortName = product?.ProductShortName,
                PackSizeCode = entity.PackSizeCode,
                PackSizeDesc = entity.PackSizeDesc,
                Amount = entity.Amount,
            };
        }

        public async Task<List<PackSizeUsageDto>> GetUsagesAsync(Guid id)
        {
            return await _unitOfWork.Repository<DemoldItem>().Query()
                .Where(di => di.PackSizeId == id)
                .OrderByDescending(di => di.Demold.DemoldDate)
                .Select(di => new PackSizeUsageDto
                {
                    DemoldId = di.DemoldId,
                    DemoldDate = di.Demold.DemoldDate,
                    ShiftName = di.Demold.Shift != null ? di.Demold.Shift.Name : null,
                    JobNo = di.JobNo,
                    ProductCode = di.ProductCode,
                    TotalQty = di.DemoldStaffs.Sum(ds => (ds.QtyA ?? 0) + (ds.QtyB ?? 0)),
                })
                .ToListAsync();
        }

        public async Task DeleteAsync(Guid id)
        {
            var repo = _unitOfWork.Repository<ItemPackSize>();
            var entity = await repo.GetByIdAsync(id)
                ?? throw new KeyNotFoundException("ไม่พบข้อมูล Pack Size");

            try
            {
                repo.Delete(entity);
                await _unitOfWork.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                throw new InvalidOperationException(
                    "ไม่สามารถลบ Pack Size ได้ เนื่องจากมีข้อมูลเปลือย (Demold) ที่เชื่อมโยงอยู่");
            }
        }
    }
}
