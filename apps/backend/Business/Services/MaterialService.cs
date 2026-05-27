using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class MaterialService : IMaterialService
{
    private const string CompletedStatus = "COMPLETED";

    private readonly IUnitOfWork _unitOfWork;
    private readonly ThepvimolDbContext _thepvimolDb;

    public MaterialService(IUnitOfWork unitOfWork, ThepvimolDbContext thepvimolDb)
    {
        _unitOfWork = unitOfWork;
        _thepvimolDb = thepvimolDb;
    }

    private static void EnsureJobEditable(JobOrder jobOrder)
    {
        if (jobOrder.JobStatus == CompletedStatus)
        {
            throw new InvalidOperationException(
                "Job นี้ปิดงานแล้ว (ผลิตเสร็จ) ไม่สามารถแก้ไขรายการเบิกวัตถุดิบได้");
        }
    }

    public async Task<PaginatedResult<MaterialRequisitionGroupDto>> GetListAsync(MaterialFilterRequest filter)
    {
        // 1. Lookups
        var statusLookup = await _unitOfWork.Repository<JobStatus>().Query()
            .ToDictionaryAsync(s => s.StatusCode, s => s.StatusName);

        var productLookup = await _thepvimolDb.VwProducts
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        // 2. ดึง JobOrder ที่สถานะ PENDING_MAT, MAT_ISSUED หรือ IN_PRODUCTION (ไม่ cancelled) พร้อม MaterialRequisitions
        //    รวม IN_PRODUCTION เพื่อให้เบิกวัตถุดิบเพิ่มได้กรณีผลิตหลายวัน
        var query = _unitOfWork.Repository<JobOrder>().Query()
            .Include(j => j.MaterialRequisitions)
            .Where(j => !j.IsCancelled && (j.JobStatus == "PENDING_MAT" || j.JobStatus == "MAT_ISSUED" || j.JobStatus == "IN_PRODUCTION" || j.JobStatus == "COMPLETED"));

        // 3. Apply group-level filters (ระดับ JobOrder)
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            query = query.Where(j => j.JobNo.Contains(filter.JobNo));

        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
            query = query.Where(j => j.ProductCode.Contains(filter.ProductCode));

        if (!string.IsNullOrWhiteSpace(filter.Status))
            query = query.Where(j => j.JobStatus == filter.Status);

        // JobNo format: J{NNN}/{MMYY} e.g. J017/0369
        // Sort by YYMM desc, then running number desc
        var jobOrders = await query
            .OrderByDescending(j => j.JobNo.Substring(7, 2) + j.JobNo.Substring(5, 2))
            .ThenByDescending(j => j.JobNo.Substring(1, 3))
            .ToListAsync();

        // 4. Map เป็น DTO พร้อม apply item-level filters
        var hasItemFilter = !string.IsNullOrWhiteSpace(filter.MatId)
                         || !string.IsNullOrWhiteSpace(filter.LotNo)
                         || filter.ReqStartDate.HasValue
                         || filter.ReqEndDate.HasValue
                         || filter.StartDate.HasValue
                         || filter.EndDate.HasValue;

        var groups = new List<MaterialRequisitionGroupDto>();

        foreach (var job in jobOrders)
        {
            var items = job.MaterialRequisitions.AsEnumerable();

            // Apply item-level filters
            if (!string.IsNullOrWhiteSpace(filter.MatId))
                items = items.Where(r => r.MaterialCode != null &&
                    r.MaterialCode.Contains(filter.MatId, StringComparison.OrdinalIgnoreCase));

            if (!string.IsNullOrWhiteSpace(filter.LotNo))
                items = items.Where(r => r.LotNo != null &&
                    r.LotNo.Contains(filter.LotNo, StringComparison.OrdinalIgnoreCase));

            if (filter.ReqStartDate.HasValue)
                items = items.Where(r => r.RequisitionDate.HasValue &&
                    r.RequisitionDate >= DateOnly.FromDateTime(filter.ReqStartDate.Value));

            if (filter.ReqEndDate.HasValue)
                items = items.Where(r => r.RequisitionDate.HasValue &&
                    r.RequisitionDate <= DateOnly.FromDateTime(filter.ReqEndDate.Value));

            if (filter.StartDate.HasValue)
                items = items.Where(r => r.ProductionDate >= DateOnly.FromDateTime(filter.StartDate.Value));

            if (filter.EndDate.HasValue)
                items = items.Where(r => r.ProductionDate <= DateOnly.FromDateTime(filter.EndDate.Value));

            var filteredItems = items.ToList();

            // ถ้ามี item-level filter → ต้องมี items match อย่างน้อย 1 รายการจึงแสดง group
            if (hasItemFilter && filteredItems.Count == 0)
                continue;

            groups.Add(new MaterialRequisitionGroupDto
            {
                JobOrderId  = job.Id,
                JobNo       = job.JobNo,
                ProductCode = job.ProductCode,
                ShortCode   = productLookup.TryGetValue(job.ProductCode, out var sc) ? sc : job.ProductCode,
                StatusCode  = job.JobStatus,
                StatusName  = statusLookup.TryGetValue(job.JobStatus, out var sn) ? sn : job.JobStatus,
                ItemCount   = filteredItems.Count,
                TotalAmount = filteredItems.Sum(r => r.Amount ?? 0),
                Items       = filteredItems.Select((r, i) => new MaterialRequisitionItemDto
                {
                    Id             = r.Id,
                    Seq            = i + 1,
                    MaterialCode   = r.MaterialCode,
                    LocationCode   = r.LocationCode,
                    LotNo          = r.LotNo,
                    ProductionDate = r.ProductionDate,
                    RequisitionDate = r.RequisitionDate,
                    Amount         = r.Amount,
                    Remark         = r.Remark,
                    CreatedAt      = AsUtc(r.CreatedAt),
                    CreatedBy      = r.CreatedBy,
                }).ToList(),
            });
        }

        // 5. Paginate ระดับ group
        var pagedItems = groups
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToList();

        return new PaginatedResult<MaterialRequisitionGroupDto>(pagedItems, groups.Count, filter.Page, filter.PageSize);
    }

    public async Task<MaterialRequisitionDetailDto?> GetDetailAsync(Guid id)
    {
        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .FirstOrDefaultAsync(j => j.Id == id);

        if (jobOrder == null) return null;

        // 3. Lookups
        var statusLookup = await _unitOfWork.Repository<JobStatus>().Query()
            .ToDictionaryAsync(s => s.StatusCode, s => s.StatusName);

        var productLookup = await _thepvimolDb.VwProducts
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        // 4. ดึงข้อมูลเพิ่มเติมจาก vw_order (โมล, ม้วนวัตถุดิบ) ผ่าน job_id
        VwOrder? vwOrder = null;
        if (jobOrder.JobId.HasValue)
        {
            vwOrder = await _thepvimolDb.VwOrders
                .FirstOrDefaultAsync(v => v.Id == (int)jobOrder.JobId.Value);
        }

        // 5. ดึง material requisition items
        var reqs = await _unitOfWork.Repository<MaterialRequisition>().Query()
            .Where(r => r.JobOrderId == jobOrder.Id)
            .ToListAsync();

        return new MaterialRequisitionDetailDto
        {
            JobOrderId    = jobOrder.Id,
            JobNo         = jobOrder.JobNo,
            ProductCode   = jobOrder.ProductCode,
            MaterialCode  = jobOrder.MaterialCode,
            ShortCode     = productLookup.TryGetValue(jobOrder.ProductCode, out var sc) ? sc : jobOrder.ProductCode,
            StatusCode    = jobOrder.JobStatus,
            StatusName    = statusLookup.TryGetValue(jobOrder.JobStatus, out var sn) ? sn : jobOrder.JobStatus,
            OrderQty      = jobOrder.OrderQty,
            OrderDate     = jobOrder.OrderDate,
            MolCode       = vwOrder?.MolCode,
            MolLenght     = vwOrder?.MolLenght,
            MolPiece      = vwOrder?.MolPiece,
            MatRollLenght = vwOrder?.MatRollLenght,
            MatRollQty    = vwOrder?.MatRollQty,
            Mode          = reqs.Count > 0 ? "edit" : "create",
            Items         = reqs.Select((r, i) => new MaterialRequisitionItemDto
            {
                Id             = r.Id,
                Seq            = i + 1,
                MaterialCode   = r.MaterialCode,
                LocationCode   = r.LocationCode,
                LotNo          = r.LotNo,
                ProductionDate = r.ProductionDate,
                RequisitionDate = r.RequisitionDate,
                Amount         = r.Amount,
                Remark         = r.Remark,
                CreatedAt      = AsUtc(r.CreatedAt),
                CreatedBy      = r.CreatedBy,
            }).ToList(),
        };
    }

    public async Task CreateAsync(MaterialRequisitionSaveRequest request, string? username)
    {
        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .FirstOrDefaultAsync(j => j.Id == request.JobOrderId)
            ?? throw new InvalidOperationException("ไม่พบ Job Order");
        EnsureJobEditable(jobOrder);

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
                LocationCode   = item.LocationCode,
                LotNo          = item.LotNo,
                ProductionDate = item.ProductionDate,
                ProductCode    = jobOrder.ProductCode,
                Amount         = item.Amount,
                Remark         = item.Remark,
                RequisitionDate = item.RequisitionDate ?? DateOnly.FromDateTime(DateTime.Today),
                CreatedAt      = DateTime.UtcNow,
                CreatedBy      = username,
            });
        }

        // เปลี่ยนสถานะ job_order เป็น MAT_ISSUED (เฉพาะตอนยังเป็น PENDING_MAT — รักษาสถานะ IN_PRODUCTION / COMPLETED ไว้)
        if (jobOrder.JobStatus == "PENDING_MAT")
        {
            jobOrder.JobStatus = "MAT_ISSUED";
            _unitOfWork.Repository<JobOrder>().Update(jobOrder);
        }

        await _unitOfWork.SaveChangesAsync();
    }

    public async Task UpdateAsync(Guid jobOrderId, MaterialRequisitionSaveRequest request, string? username)
    {
        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .FirstOrDefaultAsync(j => j.Id == jobOrderId)
            ?? throw new InvalidOperationException("ไม่พบ Job Order");
        EnsureJobEditable(jobOrder);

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
                    entity.LocationCode   = item.LocationCode;
                    entity.LotNo          = item.LotNo;
                    entity.ProductionDate = item.ProductionDate;
                    entity.Amount         = item.Amount;
                    entity.Remark         = item.Remark;
                    entity.RequisitionDate = item.RequisitionDate ?? entity.RequisitionDate;
                    entity.UpdatedAt      = DateTime.UtcNow;
                    entity.UpdatedBy      = username;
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
                    LocationCode   = item.LocationCode,
                    LotNo          = item.LotNo,
                    ProductionDate = item.ProductionDate,
                    ProductCode    = jobOrder.ProductCode,
                    Amount         = item.Amount,
                    Remark         = item.Remark,
                    RequisitionDate = item.RequisitionDate ?? DateOnly.FromDateTime(DateTime.Today),
                    CreatedAt      = DateTime.UtcNow,
                    CreatedBy      = username,
                });
            }
        }

        // เปลี่ยนสถานะ job_order เป็น MAT_ISSUED (เฉพาะตอนยังเป็น PENDING_MAT — รักษาสถานะ IN_PRODUCTION / COMPLETED ไว้)
        if (jobOrder.JobStatus == "PENDING_MAT")
        {
            jobOrder.JobStatus = "MAT_ISSUED";
            _unitOfWork.Repository<JobOrder>().Update(jobOrder);
        }

        await _unitOfWork.SaveChangesAsync();
    }

    public async Task<MaterialRequisitionItemDto> AddItemAsync(Guid jobOrderId, MaterialRequisitionItemRequest item, string? username)
    {
        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .FirstOrDefaultAsync(j => j.Id == jobOrderId)
            ?? throw new InvalidOperationException("ไม่พบ Job Order");
        EnsureJobEditable(jobOrder);

        var entity = new MaterialRequisition
        {
            Id             = Guid.NewGuid(),
            JobOrderId     = jobOrder.Id,
            JobNo          = jobOrder.JobNo,
            MaterialCode   = item.MaterialCode,
            MaterialName   = item.MaterialName,
            LocationCode   = item.LocationCode,
            LotNo          = item.LotNo,
            ProductionDate = item.ProductionDate,
            ProductCode    = jobOrder.ProductCode,
            Amount         = item.Amount,
            Remark         = item.Remark,
            RequisitionDate = item.RequisitionDate ?? DateOnly.FromDateTime(DateTime.Today),
            CreatedAt      = DateTime.UtcNow,
            CreatedBy      = username,
        };

        await _unitOfWork.Repository<MaterialRequisition>().AddAsync(entity);

        // เปลี่ยนสถานะเป็น MAT_ISSUED เมื่อเพิ่มรายการเบิก (เฉพาะตอนที่ยังเป็น PENDING_MAT)
        if (jobOrder.JobStatus == "PENDING_MAT")
        {
            jobOrder.JobStatus = "MAT_ISSUED";
            _unitOfWork.Repository<JobOrder>().Update(jobOrder);
        }

        await _unitOfWork.SaveChangesAsync();

        // คำนวณ seq จากจำนวน items ทั้งหมดของ job นี้
        var totalItems = await _unitOfWork.Repository<MaterialRequisition>().Query()
            .CountAsync(r => r.JobOrderId == jobOrderId);

        return new MaterialRequisitionItemDto
        {
            Id             = entity.Id,
            Seq            = totalItems,
            MaterialCode   = entity.MaterialCode,
            LocationCode   = entity.LocationCode,
            LotNo          = entity.LotNo,
            ProductionDate = entity.ProductionDate,
            RequisitionDate = entity.RequisitionDate,
            Amount         = entity.Amount,
            Remark         = entity.Remark,
            CreatedAt      = AsUtc(entity.CreatedAt),
            CreatedBy      = entity.CreatedBy,
        };
    }

    public async Task UpdateItemAsync(Guid jobOrderId, Guid itemId, MaterialRequisitionItemRequest item, string? username)
    {
        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .FirstOrDefaultAsync(j => j.Id == jobOrderId)
            ?? throw new InvalidOperationException("ไม่พบ Job Order");
        EnsureJobEditable(jobOrder);

        var entity = await _unitOfWork.Repository<MaterialRequisition>().Query()
            .FirstOrDefaultAsync(r => r.Id == itemId && r.JobOrderId == jobOrderId)
            ?? throw new InvalidOperationException("ไม่พบรายการเบิกวัตถุดิบ");

        entity.MaterialCode   = item.MaterialCode;
        entity.MaterialName   = item.MaterialName;
        entity.LocationCode   = item.LocationCode;
        entity.LotNo          = item.LotNo;
        entity.ProductionDate = item.ProductionDate;
        entity.Amount         = item.Amount;
        entity.Remark         = item.Remark;
        entity.RequisitionDate = item.RequisitionDate ?? entity.RequisitionDate;
        entity.UpdatedAt      = DateTime.UtcNow;
        entity.UpdatedBy      = username;

        _unitOfWork.Repository<MaterialRequisition>().Update(entity);
        await _unitOfWork.SaveChangesAsync();
    }

    public async Task DeleteItemAsync(Guid jobOrderId, Guid itemId)
    {
        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .FirstOrDefaultAsync(j => j.Id == jobOrderId)
            ?? throw new InvalidOperationException("ไม่พบ Job Order");
        EnsureJobEditable(jobOrder);

        var entity = await _unitOfWork.Repository<MaterialRequisition>().Query()
            .FirstOrDefaultAsync(r => r.Id == itemId && r.JobOrderId == jobOrderId)
            ?? throw new InvalidOperationException("ไม่พบรายการเบิกวัตถุดิบ");

        _unitOfWork.Repository<MaterialRequisition>().Delete(entity);
        await _unitOfWork.SaveChangesAsync();
    }

    public async Task<List<MaterialLookupDto>> LookupMaterialsAsync(string? search)
    {
        var query = _unitOfWork.Repository<VwMaterial>().Query();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(m => m.MatCode.Contains(term) || m.MatName.Contains(term));
        }

        var materials = await query
            .OrderBy(m => m.MatCode)
            .Take(100)
            .ToListAsync();

        return materials.Select(m => new MaterialLookupDto
        {
            MatCode = m.MatCode,
            MatName = m.MatName,
        }).ToList();
    }

    /// <summary>ค่าใน DB เป็น UTC (อ่านจาก MySQL ได้ Kind=Unspecified) → mark เป็น UTC เพื่อให้ JSON ออกมาพร้อม 'Z' ฝั่ง front จะได้แปลงเป็นเวลาไทยถูก</summary>
    private static DateTime? AsUtc(DateTime? dt) =>
        dt.HasValue ? DateTime.SpecifyKind(dt.Value, DateTimeKind.Utc) : null;
}
