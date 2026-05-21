using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class CuttingService : ICuttingService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ThepvimolDbContext _thepvimolDb;

    public CuttingService(IUnitOfWork unitOfWork, ThepvimolDbContext thepvimolDb)
    {
        _unitOfWork = unitOfWork;
        _thepvimolDb = thepvimolDb;
    }

    public async Task<PaginatedResult<CuttingListDto>> GetListAsync(CuttingFilterRequest filter)
    {
        var productLookup = await _thepvimolDb.VwProducts
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        var query = _unitOfWork.Repository<Cutting>().Query()
            .Include(c => c.Shift)
            .Include(c => c.CuttingItems)
                .ThenInclude(ci => ci.CuttingStaffs)
            .AsQueryable();

        if (filter.StartDate.HasValue)
            query = query.Where(c => c.CuttingDate >= DateOnly.FromDateTime(filter.StartDate.Value));

        if (filter.EndDate.HasValue)
            query = query.Where(c => c.CuttingDate <= DateOnly.FromDateTime(filter.EndDate.Value));

        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            query = query.Where(c => c.CuttingItems.Any(ci =>
                ci.JobNo != null && ci.JobNo.Contains(filter.JobNo)));

        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
            query = query.Where(c => c.CuttingItems.Any(ci =>
                ci.ProductCode.Contains(filter.ProductCode)));

        if (!string.IsNullOrWhiteSpace(filter.MachineCode))
            query = query.Where(c => c.CuttingItems.Any(ci =>
                ci.MachineCode.Contains(filter.MachineCode)));

        var totalCount = await query.CountAsync();

        var cuttings = await query
            .OrderByDescending(c => c.CuttingDate)
            .ThenByDescending(c => c.CreatedAt)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        var items = cuttings.Select(c => new CuttingListDto
        {
            Id = c.Id,
            CuttingDate = c.CuttingDate,
            ShiftName = c.Shift?.Name,
            StartTime = c.StartTime,
            EndTime = c.EndTime,
            Remark = c.Remark,
            CreatedBy = c.CreatedBy,
            UpdatedBy = c.UpdatedBy,
            ItemCount = c.CuttingItems.Count,
            StaffCount = c.CuttingItems.SelectMany(ci => ci.CuttingStaffs).Select(s => s.StaffId).Distinct().Count(),
            TotalQty = c.CuttingItems.SelectMany(ci => ci.CuttingStaffs).Sum(s => s.QtySum ?? 0),
            Items = c.CuttingItems.Select(ci => new CuttingItemSummaryDto
            {
                Id = ci.Id,
                JobNo = ci.JobNo,
                ProductCode = ci.ProductCode,
                ProductShortName = productLookup.TryGetValue(ci.ProductCode, out var sn) ? sn : ci.ProductCode,
                MachineCode = ci.MachineCode,
                TotalA = ci.CuttingStaffs.Sum(s => s.QtyA ?? 0),
                TotalB = ci.CuttingStaffs.Sum(s => s.QtyB ?? 0),
            }).ToList(),
        }).ToList();

        return new PaginatedResult<CuttingListDto>(items, totalCount, filter.Page, filter.PageSize);
    }

    public async Task<CreateCuttingResponse> CreateAsync(CreateCuttingRequest request)
    {
        var shift = await _unitOfWork.Repository<Shift>().Query()
            .FirstOrDefaultAsync(s => s.Id == request.ShiftId)
            ?? throw new InvalidOperationException("ไม่พบข้อมูลกะผลิต");

        var cutting = new Cutting
        {
            Id = Guid.NewGuid(),
            CuttingDate = request.CuttingDate,
            ShiftId = request.ShiftId,
            StartTime = shift.StartTime,
            EndTime = shift.EndTime,
            CreatedAt = DateTime.UtcNow,
        };

        await _unitOfWork.Repository<Cutting>().AddAsync(cutting);
        await _unitOfWork.SaveChangesAsync();

        return new CreateCuttingResponse { Id = cutting.Id };
    }

    public async Task<CuttingDetailDto?> GetDetailAsync(Guid id)
    {
        var cutting = await _unitOfWork.Repository<Cutting>().Query()
            .Include(c => c.Shift)
            .Include(c => c.CuttingItems)
                .ThenInclude(ci => ci.CuttingStaffs)
                    .ThenInclude(cs => cs.Staff)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (cutting == null) return null;

        var productLookup = await _thepvimolDb.VwProducts
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        // ดึง JobStatus ของทุก job ที่ผูกกับ cutting items นี้ (เพื่อให้ frontend lock เฉพาะ row ของ COMPLETED)
        var jobOrderIds = cutting.CuttingItems.Select(ci => ci.JobOrderId).Distinct().ToList();
        var jobStatusLookup = await _unitOfWork.Repository<JobOrder>().Query()
            .Where(j => jobOrderIds.Contains(j.Id))
            .ToDictionaryAsync(j => j.Id, j => j.JobStatus);

        // Build items (columns)
        var items = cutting.CuttingItems.Select(ci => new CuttingItemDetailDto
        {
            Id = ci.Id,
            JobOrderId = ci.JobOrderId,
            JobNo = ci.JobNo,
            ProductCode = ci.ProductCode,
            ProductShortName = productLookup.TryGetValue(ci.ProductCode, out var sn) ? sn : ci.ProductCode,
            MachineCode = ci.MachineCode,
            JobStatusCode = jobStatusLookup.TryGetValue(ci.JobOrderId, out var jsc) ? jsc : "",
        }).ToList();

        // Build staffs (rows) — collect unique staff across all items
        var allStaffEntries = cutting.CuttingItems
            .SelectMany(ci => ci.CuttingStaffs)
            .ToList();

        var uniqueStaffs = allStaffEntries
            .Select(cs => new { cs.StaffId, cs.Staff.StaffName })
            .DistinctBy(s => s.StaffId)
            .ToList();

        var staffs = uniqueStaffs.Select(s => new CuttingStaffDetailDto
        {
            StaffId = s.StaffId,
            StaffName = s.StaffName,
            Performances = cutting.CuttingItems.Select(ci =>
            {
                var entry = allStaffEntries.FirstOrDefault(cs =>
                    cs.StaffId == s.StaffId && cs.CuttingItemId == ci.Id);
                return new CuttingPerformanceDto
                {
                    Id = entry?.Id,
                    CuttingItemId = ci.Id,
                    QtyA = entry?.QtyA,
                    QtyB = entry?.QtyB,
                };
            }).ToList(),
        }).ToList();

        return new CuttingDetailDto
        {
            Id = cutting.Id,
            CuttingDate = cutting.CuttingDate,
            ShiftId = cutting.ShiftId,
            ShiftName = cutting.Shift?.Name,
            StartTime = cutting.StartTime,
            EndTime = cutting.EndTime,
            Remark = cutting.Remark,
            CreatedBy = cutting.CreatedBy,
            Items = items,
            Staffs = staffs,
        };
    }

    public async Task SaveAsync(Guid id, SaveCuttingRequest request)
    {
        var cutting = await _unitOfWork.Repository<Cutting>().Query()
            .Include(c => c.CuttingItems)
                .ThenInclude(ci => ci.CuttingStaffs)
            .FirstOrDefaultAsync(c => c.Id == id)
            ?? throw new InvalidOperationException("ไม่พบข้อมูลบันทึกการตัด");

        // Guard: ห้าม Job + เครื่องจักร ซ้ำกันใน session เดียว
        var duplicateCombo = request.Items
            .GroupBy(i => new { i.JobOrderId, i.MachineCode })
            .FirstOrDefault(g => g.Count() > 1);
        if (duplicateCombo != null)
        {
            var sample = duplicateCombo.First();
            throw new InvalidOperationException(
                $"Job {sample.JobNo ?? sample.JobOrderId.ToString()} กับเครื่อง {sample.MachineCode} ถูกเพิ่มซ้ำในรายการเดียวกัน");
        }

        // Update header
        cutting.StartTime = request.StartTime;
        cutting.EndTime = request.EndTime;
        cutting.Remark = request.Remark;
        cutting.UpdatedAt = DateTime.UtcNow;

        var cuttingItemRepo = _unitOfWork.Repository<CuttingItem>();
        var cuttingStaffRepo = _unitOfWork.Repository<CuttingStaff>();

        // Remove all existing staff entries first (will recreate from request)
        var allExistingStaffs = cutting.CuttingItems.SelectMany(ci => ci.CuttingStaffs).ToList();
        foreach (var staff in allExistingStaffs)
            cuttingStaffRepo.Delete(staff);

        // Guard: ห้ามลบรายการของ Job ที่ปิดงานแล้ว (UI ป้องกันแล้ว — กันเหตุ tampering API)
        var jobIdsInCutting = cutting.CuttingItems.Select(ci => ci.JobOrderId).Distinct().ToList();
        var completedJobIds = (await _unitOfWork.Repository<JobOrder>().Query()
            .Where(j => jobIdsInCutting.Contains(j.Id) && j.JobStatus == "COMPLETED")
            .Select(j => j.Id)
            .ToListAsync()).ToHashSet();

        // Sync items — remove items not in request
        var requestItemIds = request.Items.Where(i => i.Id.HasValue).Select(i => i.Id!.Value).ToHashSet();

        if (completedJobIds.Count > 0)
        {
            var illegallyRemoved = cutting.CuttingItems
                .Where(ci => completedJobIds.Contains(ci.JobOrderId) && !requestItemIds.Contains(ci.Id))
                .Select(ci => ci.JobNo ?? "-")
                .Distinct()
                .ToList();
            if (illegallyRemoved.Count > 0)
            {
                throw new InvalidOperationException(
                    $"ไม่สามารถลบรายการของ Job ที่ปิดงานแล้วได้: {string.Join(", ", illegallyRemoved)}");
            }
        }

        var itemsToRemove = cutting.CuttingItems.Where(ci => !requestItemIds.Contains(ci.Id)).ToList();
        foreach (var item in itemsToRemove)
            cuttingItemRepo.Delete(item);

        // Build ordered list of item GUIDs (by index in request.Items)
        var resolvedItemIds = new List<Guid>();

        foreach (var reqItem in request.Items)
        {
            if (reqItem.Id.HasValue)
            {
                // Update existing item
                var existing = cutting.CuttingItems.FirstOrDefault(ci => ci.Id == reqItem.Id.Value);
                if (existing != null)
                {
                    existing.JobOrderId = reqItem.JobOrderId;
                    existing.JobNo = reqItem.JobNo;
                    existing.ProductCode = reqItem.ProductCode;
                    existing.MachineCode = reqItem.MachineCode;
                    existing.UpdatedAt = DateTime.UtcNow;
                    resolvedItemIds.Add(existing.Id);
                }
            }
            else
            {
                // Add new item
                var newItem = new CuttingItem
                {
                    Id = Guid.NewGuid(),
                    CuttingId = id,
                    JobOrderId = reqItem.JobOrderId,
                    JobNo = reqItem.JobNo,
                    ProductCode = reqItem.ProductCode,
                    MachineCode = reqItem.MachineCode,
                    CreatedAt = DateTime.UtcNow,
                };
                await cuttingItemRepo.AddAsync(newItem);
                resolvedItemIds.Add(newItem.Id);
            }
        }

        // Create staff entries from request — ใช้ ItemIndex เพื่อ resolve เป็น real GUID
        foreach (var reqStaff in request.Staffs)
        {
            foreach (var perf in reqStaff.Performances)
            {
                if ((perf.QtyA ?? 0) == 0 && (perf.QtyB ?? 0) == 0)
                    continue; // Skip empty entries

                if (perf.ItemIndex < 0 || perf.ItemIndex >= resolvedItemIds.Count)
                    continue; // Skip invalid index

                var newStaff = new CuttingStaff
                {
                    Id = Guid.NewGuid(),
                    CuttingId = id,
                    CuttingItemId = resolvedItemIds[perf.ItemIndex],
                    StaffId = reqStaff.StaffId,
                    QtyA = perf.QtyA,
                    QtyB = perf.QtyB,
                    QtySum = (perf.QtyA ?? 0) + (perf.QtyB ?? 0),
                    CreatedAt = DateTime.UtcNow,
                };
                await cuttingStaffRepo.AddAsync(newStaff);
            }
        }

        await _unitOfWork.SaveChangesAsync();
    }

    public async Task<bool> DeleteAsync(Guid id)
    {
        var cutting = await _unitOfWork.Repository<Cutting>().Query()
            .Include(c => c.CuttingItems)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (cutting == null) return false;

        // ลบได้เฉพาะบันทึกที่ไม่มีรายการแล้ว — ต้องลบรายการ (Job) ออกให้หมดก่อน
        if (cutting.CuttingItems.Any())
            throw new InvalidOperationException("ไม่สามารถลบได้ กรุณาลบรายการทั้งหมดออกจากบันทึกการตัดนี้ก่อน");

        _unitOfWork.Repository<Cutting>().Delete(cutting);
        await _unitOfWork.SaveChangesAsync();

        return true;
    }

    public async Task<List<JobOrderLookupDto>> LookupJobOrdersAsync(string? search)
    {
        var productLookup = await _thepvimolDb.VwProducts
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        var query = _unitOfWork.Repository<JobOrder>().Query()
            .Where(j => j.IsCancelled != true && j.JobStatus == "IN_PRODUCTION");

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(j =>
                (j.JobNo != null && j.JobNo.Contains(term)) ||
                j.ProductCode.Contains(term));
        }

        var jobs = await query
            .OrderByDescending(j => j.OrderDate)
            .Take(50)
            .ToListAsync();

        return jobs.Select(j => new JobOrderLookupDto
        {
            Id = j.Id,
            JobNo = j.JobNo ?? "",
            ProductCode = j.ProductCode,
            ProductShortName = productLookup.TryGetValue(j.ProductCode, out var sn) ? sn : null,
        }).ToList();
    }

    public async Task<List<MachineLookupDto>> LookupMachinesAsync()
    {
        var machines = await _unitOfWork.Repository<Machine>().Query()
            .Where(m => m.MachineType == "CUT")
            .OrderBy(m => m.MachineCode)
            .ToListAsync();

        return machines.Select(m => new MachineLookupDto
        {
            MachineCode = m.MachineCode,
            MachineName = m.MachineName,
        }).ToList();
    }

    public async Task<List<MoldingTotalDto>> GetMoldingTotalsAsync(List<Guid> jobOrderIds, Guid? excludeCuttingId = null)
    {
        if (jobOrderIds == null || jobOrderIds.Count == 0)
            return new List<MoldingTotalDto>();

        var results = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Where(po => po.JobOrderId.HasValue && jobOrderIds.Contains(po.JobOrderId.Value))
            .Include(po => po.JobOrder)
            .SelectMany(po => po.ProductionRecords, (po, pr) => new
            {
                JobOrderId = po.JobOrderId!.Value,
                JobNo = po.JobOrder != null ? po.JobOrder.JobNo : null,
                QtyA = pr.QtyA ?? 0,
                QtyB = pr.QtyB ?? 0,
            })
            .GroupBy(x => new { x.JobOrderId, x.JobNo })
            .Select(g => new MoldingTotalDto
            {
                JobOrderId = g.Key.JobOrderId,
                JobNo = g.Key.JobNo,
                TotalQtyA = g.Sum(x => x.QtyA),
                TotalQtyB = g.Sum(x => x.QtyB),
            })
            .ToListAsync();

        // Include jobs that have no production records (molding total = 0)
        var foundIds = results.Select(r => r.JobOrderId).ToHashSet();
        var missingIds = jobOrderIds.Where(id => !foundIds.Contains(id)).ToList();
        if (missingIds.Any())
        {
            var jobOrders = await _unitOfWork.Repository<JobOrder>().Query()
                .Where(j => missingIds.Contains(j.Id))
                .ToListAsync();

            foreach (var jo in jobOrders)
            {
                results.Add(new MoldingTotalDto
                {
                    JobOrderId = jo.Id,
                    JobNo = jo.JobNo,
                    TotalQtyA = 0,
                    TotalQtyB = 0,
                });
            }
        }

        // Existing cut totals across other sessions (cross-day) — same job, exclude current session,
        // grouped per CuttingDate so the modal can show a breakdown
        var cuttingStaffQuery = _unitOfWork.Repository<CuttingStaff>().Query()
            .Where(cs => jobOrderIds.Contains(cs.CuttingItem.JobOrderId));

        if (excludeCuttingId.HasValue)
            cuttingStaffQuery = cuttingStaffQuery.Where(cs => cs.CuttingId != excludeCuttingId.Value);

        var existingByJobAndDate = await cuttingStaffQuery
            .GroupBy(cs => new { cs.CuttingItem.JobOrderId, cs.Cutting.CuttingDate })
            .Select(g => new
            {
                g.Key.JobOrderId,
                g.Key.CuttingDate,
                Total = g.Sum(cs => (cs.QtyA ?? 0) + (cs.QtyB ?? 0)),
            })
            .ToListAsync();

        var existingByJob = existingByJobAndDate
            .GroupBy(x => x.JobOrderId)
            .ToDictionary(
                g => g.Key,
                g => g.Select(x => new CuttingByDateDto
                {
                    Date = x.CuttingDate,
                    Total = x.Total,
                }).OrderBy(d => d.Date).ToList()
            );

        foreach (var r in results)
            r.ExistingCuttingByDate = existingByJob.GetValueOrDefault(r.JobOrderId, new List<CuttingByDateDto>());

        return results;
    }
}
