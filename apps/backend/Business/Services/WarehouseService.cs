using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Warehouse;
using System.Globalization;

namespace TPCS.Api.Business.Services;

public class WarehouseService : IWarehouseService
{
    private readonly AppDbContext _context;
    private readonly ThepvimolDbContext _thepvimolDb;

    public WarehouseService(AppDbContext context, ThepvimolDbContext thepvimolDb)
    {
        _context = context;
        _thepvimolDb = thepvimolDb;
    }

    // ... GetDailyInboundSummaryAsync method is here ...
    public async Task<PaginatedResult<WarehouseDailySummaryDto>> GetDailyInboundSummaryAsync(WarehouseInboundFilterRequest filter)
    {
        var query = _context.GoodsReceipts.AsQueryable();

        if (filter.StartDate.HasValue)
        {
            query = query.Where(x => x.ReceiptDate >= DateOnly.FromDateTime(filter.StartDate.Value));
        }
        if (filter.EndDate.HasValue)
        {
            query = query.Where(x => x.ReceiptDate <= DateOnly.FromDateTime(filter.EndDate.Value));
        }

        var rawData = await query
            .SelectMany(h => h.GoodsReceiptItems.DefaultIfEmpty(), (h, i) => new
            {
                Id = h.Id,
                Date = h.ReceiptDate,
                ProductCode = i != null ? i.ProductCode : null,
                JobOrderId = i != null ? i.JobOrderId : null,
                TotalBoxesForItem = i != null ? i.TotalQty : 0,
                TotalPcsForItem = i != null ? i.PieceQty : 0
            })
            .ToListAsync();

        var groupedData = rawData
            .GroupBy(x => x.Date)
            .Select(g => new WarehouseDailySummaryDto
            {
                Id = g.OrderByDescending(x => x.Id).First().Id,
                Date = g.Key.ToDateTime(TimeOnly.MinValue),
                ProductCount = g.Select(x => x.ProductCode).Distinct().Count(x => x != null),
                JobCount = g.Select(x => x.JobOrderId).Distinct().Count(x => x != null),
                TotalBoxes = g.Sum(x => x.TotalBoxesForItem ?? 0),
                TotalPcs = g.Sum(x => x.TotalPcsForItem ?? 0)
            })
            .OrderByDescending(x => x.Date)
            .ToList();

        var totalCount = groupedData.Count;
        var items = groupedData
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToList();

        return new PaginatedResult<WarehouseDailySummaryDto>
        {
            Items = items,
            TotalCount = totalCount,
            Page = filter.Page,
            PageSize = filter.PageSize,
            TotalPages = (int)Math.Ceiling(totalCount / (double)filter.PageSize)
        };
    }

    // ... GetInboundDetailAsync method is here ...
    public async Task<ApiResponse<WarehouseInboundDetailDto>> GetInboundDetailAsync(Guid id)
    {
        GoodsReceipt? receipt = await _context.GoodsReceipts
            .Include(x => x.GoodsReceiptItems).ThenInclude(i => i.GoodsReceiptSlots)
            .Include(x => x.GoodsReceiptItems).ThenInclude(i => i.JobOrder)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (receipt == null)
            return ApiResponse<WarehouseInboundDetailDto>.Fail("Data not found");

        // Lookup location names
        var locationCodes = receipt.GoodsReceiptItems
            .Where(i => !string.IsNullOrEmpty(i.Location))
            .Select(i => i.Location!)
            .Distinct()
            .ToList();
        var locationLookup = await _thepvimolDb.VwStockLocations
            .Where(l => locationCodes.Contains(l.LocationCode))
            .ToDictionaryAsync(l => l.LocationCode, l => l.LocationName);

        var dto = new WarehouseInboundDetailDto
        {
            Id = receipt.Id,
            Date = receipt.ReceiptDate.ToDateTime(TimeOnly.MinValue),
            Items = receipt.GoodsReceiptItems.Select(item =>
            {
                int maxSlot = 17;
                if (item.GoodsReceiptSlots != null && item.GoodsReceiptSlots.Any())
                {
                    maxSlot = Math.Max(17, item.GoodsReceiptSlots.Max(s => s.SlotNo));
                }

                var slots = new List<int?>(new int?[maxSlot]);
                if (item.GoodsReceiptSlots != null)
                {
                    foreach (var slot in item.GoodsReceiptSlots)
                    {
                        if (slot.SlotNo >= 1 && slot.SlotNo <= maxSlot)
                        {
                            slots[slot.SlotNo - 1] = slot.Qty;
                        }
                    }
                }

                return new WarehouseInboundDetailItemDto
                {
                    Id = item.Id,
                    ProductCode = item.ProductCode,
                    ProductName = item.JobOrder?.ProductName,
                    JobOrderId = item.JobOrderId,
                    JobNo = item.JobOrder != null ? item.JobOrder.JobNo : "",
                    JobStatusCode = item.JobOrder?.JobStatus,
                    Location = item.Location ?? string.Empty,
                    LocationName = !string.IsNullOrEmpty(item.Location) && locationLookup.TryGetValue(item.Location, out var locName) ? locName : null,
                    QtyPerBox = item.QtyPerBox ?? 0,
                    PieceQty = item.PieceQty,
                    RemainderQty = item.RemainderQty,
                    Slots = slots
                };
            }).ToList()
        };

        return ApiResponse<WarehouseInboundDetailDto>.Ok(dto);
    }

    // ... SaveInboundAsync method is here ...
    public async Task<ApiResponse<string>> SaveInboundAsync(WarehouseInboundSaveRequest request)
    {
        GoodsReceipt? receipt = null;

        if (request.Id.HasValue && request.Id.Value != Guid.Empty)
        {
            receipt = await _context.GoodsReceipts
               .Include(x => x.GoodsReceiptItems)
               .ThenInclude(i => i.GoodsReceiptSlots)
               .FirstOrDefaultAsync(x => x.Id == request.Id.Value);

            if (receipt == null) return ApiResponse<string>.Fail("Receipt not found");

            receipt.ReceiptDate = DateOnly.FromDateTime(request.ReceiptDate);
            receipt.Remark = request.Remark;
            receipt.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            receipt = new GoodsReceipt
            {
                Id = Guid.NewGuid(),
                ReceiptDate = DateOnly.FromDateTime(request.ReceiptDate),
                Remark = request.Remark,
                CreatedAt = DateTime.UtcNow,
                GoodsReceiptItems = new List<GoodsReceiptItem>()
            };
            await _context.GoodsReceipts.AddAsync(receipt);
        }

        // Guard: ห้าม add/edit รายการของ Job ที่ปิดงานแล้ว
        var jobIdsToCheck = new HashSet<Guid>();
        foreach (var itemDto in request.Items)
        {
            if (itemDto.JobOrderId.HasValue)
                jobIdsToCheck.Add(itemDto.JobOrderId.Value);
        }
        if (receipt.GoodsReceiptItems != null)
        {
            foreach (var existing in receipt.GoodsReceiptItems)
            {
                if (existing.JobOrderId.HasValue)
                    jobIdsToCheck.Add(existing.JobOrderId.Value);
            }
        }
        var completedJobs = jobIdsToCheck.Count > 0
            ? await _context.JobOrders
                .Where(j => jobIdsToCheck.Contains(j.Id) && j.JobStatus == "COMPLETED")
                .ToDictionaryAsync(j => j.Id, j => j.JobNo)
            : new Dictionary<Guid, string>();

        foreach (var itemDto in request.Items)
        {
            // Add ใหม่ → ห้ามชี้ไป Job COMPLETED
            if (!itemDto.Id.HasValue && itemDto.JobOrderId.HasValue
                && completedJobs.TryGetValue(itemDto.JobOrderId.Value, out var addJobNo))
            {
                return ApiResponse<string>.Fail(
                    $"ไม่สามารถเพิ่มรายการของ Job ที่ปิดงานแล้ว: {addJobNo}");
            }
            // Edit รายการเดิม → ห้ามถ้า Job เดิมเป็น COMPLETED
            if (itemDto.Id.HasValue)
            {
                var existingItem = receipt.GoodsReceiptItems?.FirstOrDefault(x => x.Id == itemDto.Id.Value);
                if (existingItem?.JobOrderId is Guid existingJobId
                    && completedJobs.TryGetValue(existingJobId, out var editJobNo))
                {
                    return ApiResponse<string>.Fail(
                        $"ไม่สามารถแก้ไขรายการของ Job ที่ปิดงานแล้ว: {editJobNo}");
                }
            }
        }

        foreach (var itemDto in request.Items)
        {
            GoodsReceiptItem? item = null;

            if (itemDto.Id.HasValue)
            {
                item = receipt.GoodsReceiptItems?.FirstOrDefault(x => x.Id == itemDto.Id.Value);
            }

            if (item == null)
            {
                item = new GoodsReceiptItem
                {
                    Id = Guid.NewGuid(),
                    GoodsReceiptId = receipt.Id,
                    ProductCode = itemDto.ProductCode ?? "",
                    JobOrderId = itemDto.JobOrderId,
                    CreatedAt = DateTime.UtcNow,
                    GoodsReceiptSlots = new List<GoodsReceiptSlot>()
                };

                if (receipt.GoodsReceiptItems == null) receipt.GoodsReceiptItems = new List<GoodsReceiptItem>();
                receipt.GoodsReceiptItems.Add(item);

                await _context.GoodsReceiptItems.AddAsync(item);
            }
            else
            {
                _context.Entry(item).State = EntityState.Modified;
            }

            item.ProductCode = itemDto.ProductCode ?? "";
            item.JobOrderId = itemDto.JobOrderId;
            item.ItemPackId = itemDto.ItemPackId;
            item.Location = itemDto.Location;
            item.QtyPerBox = itemDto.QtyPerBox;
            item.RemainderQty = itemDto.RemainderQty;
            item.UpdatedAt = DateTime.UtcNow;

            if (item.GoodsReceiptSlots != null && item.GoodsReceiptSlots.Any())
            {
                _context.GoodsReceiptSlots.RemoveRange(item.GoodsReceiptSlots);
            }

            item.GoodsReceiptSlots = new List<GoodsReceiptSlot>();

            int totalQty = 0;
            if (itemDto.Slots != null)
            {
                for (int i = 0; i < itemDto.Slots.Count; i++)
                {
                    var qty = itemDto.Slots[i];
                    if (qty.HasValue && qty.Value > 0)
                    {
                        var newSlot = new GoodsReceiptSlot
                        {
                            Id = Guid.NewGuid(),
                            GoodsReceiptItemId = item.Id,
                            SlotNo = i + 1,
                            Qty = qty.Value
                        };
                        item.GoodsReceiptSlots.Add(newSlot);
                        await _context.GoodsReceiptSlots.AddAsync(newSlot);
                        totalQty += qty.Value;
                    }
                }
            }
            item.TotalQty = totalQty;
            item.PieceQty = totalQty * item.QtyPerBox;
        }

        await _context.SaveChangesAsync();

        return ApiResponse<string>.Ok(receipt.Id.ToString(), "Saved successfully");
    }

    public async Task<ApiResponse<string>> CreateEmptyInboundAsync(string date)
    {
        // แปลง string date เป็น DateTime
        if (!DateTime.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var receiptDateTime))
        {
            // ลองเผื่อ format อื่นๆ ด้วย TryParse ปกติ แต่บังคับ InvariantCulture
            if (!DateTime.TryParse(date, CultureInfo.InvariantCulture, DateTimeStyles.None, out receiptDateTime))
            {
                return ApiResponse<string>.Fail("Invalid date format.");
            }
        }
        var receiptDate = DateOnly.FromDateTime(receiptDateTime);

        // ตรวจสอบว่ามีใบรับของสำหรับวันนี้แล้วหรือยัง (ป้องกันการสร้างซ้ำซ้อน)
        var existing = await _context.GoodsReceipts
            .FirstOrDefaultAsync(x => x.ReceiptDate == receiptDate);

        if (existing != null)
        {
            // ถ้ามีอยู่แล้ว ก็ส่ง ID เดิมกลับไปเลย
            return ApiResponse<string>.Ok(existing.Id.ToString(), "Receipt for this date already exists.");
        }

        // ถ้ายังไม่มี ก็สร้างใหม่
        var newReceipt = new GoodsReceipt
        {
            Id = Guid.NewGuid(),
            ReceiptDate = receiptDate,
            CreatedAt = DateTime.UtcNow,
            GoodsReceiptItems = new List<GoodsReceiptItem>()
        };

        await _context.GoodsReceipts.AddAsync(newReceipt);
        await _context.SaveChangesAsync();

        // ส่ง GUID ใหม่ที่เพิ่งสร้างกลับไป
        return ApiResponse<string>.Ok(newReceipt.Id.ToString(), "Empty receipt created successfully.");
    }

    // เพิ่มฟังก์ชัน Delete ใหม่ที่นี่
    public async Task<ApiResponse<string>> DeleteInboundItemAsync(Guid itemId)
    {
        // 1. ค้นหา Item ที่ต้องการลบ พร้อมกับข้อมูล Slots + JobOrder
        var itemToDelete = await _context.GoodsReceiptItems
            .Include(i => i.GoodsReceiptSlots)
            .Include(i => i.JobOrder)
            .FirstOrDefaultAsync(i => i.Id == itemId);

        // 2. ตรวจสอบว่ามีข้อมูลหรือไม่
        if (itemToDelete == null)
        {
            return ApiResponse<string>.Fail("Item not found");
        }

        // Guard: ห้ามลบรายการของ Job ที่ปิดงานแล้ว
        if (itemToDelete.JobOrder?.JobStatus == "COMPLETED")
        {
            return ApiResponse<string>.Fail(
                $"ไม่สามารถลบรายการของ Job ที่ปิดงานแล้ว: {itemToDelete.JobOrder.JobNo}");
        }

        // 3. ลบข้อมูลใน Slots ที่เกี่ยวข้องออกก่อน (ถ้ามี)
        if (itemToDelete.GoodsReceiptSlots != null && itemToDelete.GoodsReceiptSlots.Any())
        {
            _context.GoodsReceiptSlots.RemoveRange(itemToDelete.GoodsReceiptSlots);
        }

        // 4. ลบ Item หลัก
        _context.GoodsReceiptItems.Remove(itemToDelete);

        // 5. บันทึกการเปลี่ยนแปลงลงฐานข้อมูล
        await _context.SaveChangesAsync();

        // 6. ส่งผลลัพธ์ว่าทำสำเร็จ
        return ApiResponse<string>.Ok(itemId.ToString(), "Item deleted successfully");
    }

    public async Task<ApiResponse<string>> DeleteInboundAsync(string date)
    {
        // 1. ตรวจสอบและแปลง Date
        if (!DateTime.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var receiptDateTime))
        {
            if (!DateTime.TryParse(date, CultureInfo.InvariantCulture, DateTimeStyles.None, out receiptDateTime))
            {
                // ถ้า Date ไม่ถูก ฟอลแบ็คไปลองหาด้วย Guid เผื่อผู้ใช้ส่งเป็น ID ตรงๆ มา
                if (!Guid.TryParse(date, out var inboundId))
                {
                    return ApiResponse<string>.Fail("Invalid date format or ID.");
                }

                var receiptById = await _context.GoodsReceipts
                    .Include(r => r.GoodsReceiptItems)
                    .ThenInclude(i => i.GoodsReceiptSlots)
                    .FirstOrDefaultAsync(r => r.Id == inboundId);

                if (receiptById == null) return ApiResponse<string>.Fail("Receipt not found");

                // ลบ Slot -> Item -> Receipt
                foreach (var item in receiptById.GoodsReceiptItems)
                {
                    if (item.GoodsReceiptSlots != null && item.GoodsReceiptSlots.Any())
                    {
                        _context.GoodsReceiptSlots.RemoveRange(item.GoodsReceiptSlots);
                    }
                }
                _context.GoodsReceiptItems.RemoveRange(receiptById.GoodsReceiptItems);
                _context.GoodsReceipts.Remove(receiptById);
                
                await _context.SaveChangesAsync();
                return ApiResponse<string>.Ok(inboundId.ToString(), "Inbound deleted successfully");
            }
        }

        var receiptDate = DateOnly.FromDateTime(receiptDateTime);

        // 2. ค้นหาวันที่นั้น
        var receipt = await _context.GoodsReceipts
            .Include(r => r.GoodsReceiptItems)
            .ThenInclude(i => i.GoodsReceiptSlots)
            .FirstOrDefaultAsync(r => r.ReceiptDate == receiptDate);

        if (receipt == null)
        {
            return ApiResponse<string>.Fail("Receipt not found for this date");
        }

        // 3. ลบข้อมูลลูก (Slots และ Items) ก่อนลบ Header
        foreach (var item in receipt.GoodsReceiptItems)
        {
            if (item.GoodsReceiptSlots != null && item.GoodsReceiptSlots.Any())
            {
                _context.GoodsReceiptSlots.RemoveRange(item.GoodsReceiptSlots);
            }
        }
        
        if (receipt.GoodsReceiptItems != null && receipt.GoodsReceiptItems.Any())
        {
            _context.GoodsReceiptItems.RemoveRange(receipt.GoodsReceiptItems);
        }

        // 4. ลบ Header
        _context.GoodsReceipts.Remove(receipt);

        // 5. บันทึก
        await _context.SaveChangesAsync();

        return ApiResponse<string>.Ok(receipt.Id.ToString(), "Inbound deleted successfully");
    }
}
