using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class MaterialService : IMaterialService
{
    private readonly IUnitOfWork _unitOfWork;

    public MaterialService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<PaginatedResult<MaterialRequisitionGroupDto>> GetListAsync(MaterialFilterRequest filter)
    {
        // 1. Lookups
        var statusLookup = await _unitOfWork.Repository<JobStatus>().Query()
            .ToDictionaryAsync(s => s.StatusCode, s => s.StatusName);

        var productLookup = await _unitOfWork.Repository<VwProduct>().Query()
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        // 2. ดึง requisitions พร้อม JobOrder
        var reqs = await _unitOfWork.Repository<MaterialRequisition>().Query()
            .Include(r => r.JobOrder)
            .ToListAsync();

        // 3. Apply item-level filters ก่อน group
        if (!string.IsNullOrWhiteSpace(filter.MatId))
            reqs = reqs.Where(r => r.MaterialCode != null &&
                r.MaterialCode.Contains(filter.MatId, StringComparison.OrdinalIgnoreCase)).ToList();

        if (!string.IsNullOrWhiteSpace(filter.LotNo))
            reqs = reqs.Where(r => r.LotNo != null &&
                r.LotNo.Contains(filter.LotNo, StringComparison.OrdinalIgnoreCase)).ToList();

        if (filter.StartDate.HasValue)
            reqs = reqs.Where(r => r.ProductionDate >= DateOnly.FromDateTime(filter.StartDate.Value)).ToList();

        if (filter.EndDate.HasValue)
            reqs = reqs.Where(r => r.ProductionDate <= DateOnly.FromDateTime(filter.EndDate.Value)).ToList();

        // 4. Group by JobNo แล้ว map เป็น DTO
        var groups = reqs
            .GroupBy(r => r.JobNo ?? "")
            .Select(g =>
            {
                var first = g.First();
                var productCode = first.JobOrder?.ProductCode ?? first.ProductCode ?? "";
                var jobStatus = first.JobOrder?.JobStatus ?? "PENDING_MAT";

                return new MaterialRequisitionGroupDto
                {
                    JobOrderId  = first.JobOrderId,
                    JobNo       = g.Key,
                    ProductCode = productCode,
                    ShortCode   = productLookup.TryGetValue(productCode, out var sc) ? sc : productCode,
                    StatusCode  = jobStatus,
                    StatusName  = statusLookup.TryGetValue(jobStatus, out var sn) ? sn : jobStatus,
                    ItemCount   = g.Count(),
                    TotalAmount = g.Sum(r => r.Amount ?? 0),
                    Items       = g.Select((r, i) => new MaterialRequisitionItemDto
                    {
                        Id             = r.Id,
                        Seq            = i + 1,
                        MaterialCode   = r.MaterialCode,
                        LotNo          = r.LotNo,
                        ProductionDate = r.ProductionDate,
                        Amount         = r.Amount,
                        Remark         = r.Remark,
                    }).ToList(),
                };
            })
            .AsEnumerable();

        // 5. Apply group-level filters
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            groups = groups.Where(g => g.JobNo.Contains(filter.JobNo, StringComparison.OrdinalIgnoreCase));

        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
            groups = groups.Where(g =>
                g.ProductCode.Contains(filter.ProductCode, StringComparison.OrdinalIgnoreCase) ||
                g.ShortCode.Contains(filter.ProductCode, StringComparison.OrdinalIgnoreCase));

        if (!string.IsNullOrWhiteSpace(filter.Status))
            groups = groups.Where(g => g.StatusCode.Equals(filter.Status, StringComparison.OrdinalIgnoreCase));

        // 6. Paginate ระดับ group
        var list = groups.ToList();
        var items = list
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToList();

        return new PaginatedResult<MaterialRequisitionGroupDto>(items, list.Count, filter.Page, filter.PageSize);
    }

    public async Task<MaterialRequisitionDetailDto?> GetDetailAsync(Guid id)
    {
        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .FirstOrDefaultAsync(j => j.Id == id);

        if (jobOrder == null) return null;

        // 3. Lookups
        var statusLookup = await _unitOfWork.Repository<JobStatus>().Query()
            .ToDictionaryAsync(s => s.StatusCode, s => s.StatusName);

        var productLookup = await _unitOfWork.Repository<VwProduct>().Query()
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        // 4. ดึง material requisition items
        var reqs = await _unitOfWork.Repository<MaterialRequisition>().Query()
            .Where(r => r.JobOrderId == jobOrder.Id)
            .ToListAsync();

        return new MaterialRequisitionDetailDto
        {
            JobOrderId  = jobOrder.Id,
            JobNo       = jobOrder.JobNo,
            ProductCode = jobOrder.ProductCode,
            ShortCode   = productLookup.TryGetValue(jobOrder.ProductCode, out var sc) ? sc : jobOrder.ProductCode,
            StatusCode  = jobOrder.JobStatus,
            StatusName  = statusLookup.TryGetValue(jobOrder.JobStatus, out var sn) ? sn : jobOrder.JobStatus,
            OrderQty    = jobOrder.OrderQty,
            OrderDate   = jobOrder.OrderDate,
            Mode        = reqs.Count > 0 ? "edit" : "create",
            Items       = reqs.Select((r, i) => new MaterialRequisitionItemDto
            {
                Id             = r.Id,
                Seq            = i + 1,
                MaterialCode   = r.MaterialCode,
                LotNo          = r.LotNo,
                ProductionDate = r.ProductionDate,
                Amount         = r.Amount,
                Remark         = r.Remark,
            }).ToList(),
        };
    }

    public async Task CreateAsync(MaterialRequisitionSaveRequest request)
    {
        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .FirstOrDefaultAsync(j => j.Id == request.JobOrderId)
            ?? throw new InvalidOperationException("ไม่พบ Job Order");

        var repo = _unitOfWork.Repository<MaterialRequisition>();

        foreach (var item in request.Items)
        {
            await repo.AddAsync(new MaterialRequisition
            {
                Id             = Guid.NewGuid(),
                JobOrderId     = jobOrder.Id,
                JobNo          = jobOrder.JobNo,
                MaterialCode   = item.MaterialCode,
                MaterialName   = item.MaterialName,
                LotNo          = item.LotNo,
                ProductionDate = item.ProductionDate,
                ProductCode    = jobOrder.ProductCode,
                Amount         = item.Amount,
                Remark         = item.Remark,
            });
        }

        // เปลี่ยนสถานะ job_order เป็น MAT_ISSUED
        jobOrder.JobStatus = "MAT_ISSUED";
        _unitOfWork.Repository<JobOrder>().Update(jobOrder);

        await _unitOfWork.SaveChangesAsync();
    }

    public async Task UpdateAsync(Guid jobOrderId, MaterialRequisitionSaveRequest request)
    {
        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .FirstOrDefaultAsync(j => j.Id == jobOrderId)
            ?? throw new InvalidOperationException("ไม่พบ Job Order");

        var repo = _unitOfWork.Repository<MaterialRequisition>();

        var existing = await repo.Query()
            .Where(r => r.JobOrderId == jobOrderId)
            .ToListAsync();

        var requestItemIds = request.Items
            .Where(i => i.Id.HasValue)
            .Select(i => i.Id!.Value)
            .ToHashSet();

        // ลบ items ที่ไม่อยู่ใน request
        foreach (var item in existing.Where(e => !requestItemIds.Contains(e.Id)))
        {
            repo.Delete(item);
        }

        foreach (var item in request.Items)
        {
            if (item.Id.HasValue)
            {
                // Update existing item
                var entity = existing.FirstOrDefault(e => e.Id == item.Id.Value);
                if (entity != null)
                {
                    entity.MaterialCode   = item.MaterialCode;
                    entity.MaterialName   = item.MaterialName;
                    entity.LotNo          = item.LotNo;
                    entity.ProductionDate = item.ProductionDate;
                    entity.Amount         = item.Amount;
                    entity.Remark         = item.Remark;
                    repo.Update(entity);
                }
            }
            else
            {
                // Insert new item
                await repo.AddAsync(new MaterialRequisition
                {
                    Id             = Guid.NewGuid(),
                    JobOrderId     = jobOrder.Id,
                    JobNo          = jobOrder.JobNo,
                    MaterialCode   = item.MaterialCode,
                    MaterialName   = item.MaterialName,
                    LotNo          = item.LotNo,
                    ProductionDate = item.ProductionDate,
                    ProductCode    = jobOrder.ProductCode,
                    Amount         = item.Amount,
                    Remark         = item.Remark,
                });
            }
        }

        // เปลี่ยนสถานะ job_order เป็น MAT_ISSUED
        jobOrder.JobStatus = "MAT_ISSUED";
        _unitOfWork.Repository<JobOrder>().Update(jobOrder);

        await _unitOfWork.SaveChangesAsync();
    }
}
