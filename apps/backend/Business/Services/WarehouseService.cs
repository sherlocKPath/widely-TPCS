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

    public WarehouseService(AppDbContext context)
    {
        _context = context;
    }

    // ... GetDailyInboundSummaryAsync method is here ...
    public async Task<PaginatedResult<WarehouseDailySummaryDto>> GetDailyInboundSummaryAsync(WarehouseInboundFilterRequest filter)
    {
        var query = _context.GoodsReceipts.AsQueryable();

        if (filter.StartDate.HasValue)
        {
            query = query.Where(x => x.ReceiptDate >= filter.StartDate.Value.Date);
        }
        if (filter.EndDate.HasValue)
        {
            query = query.Where(x => x.ReceiptDate <= filter.EndDate.Value.Date);
        }

        var rawData = await query
            .SelectMany(h => h.Items.DefaultIfEmpty(), (h, i) => new
            {
                Id = h.Id,
                Date = h.ReceiptDate,
                ProductCode = i != null ? i.ProductCode : null,
                JobNo = i != null ? i.JobNo : null,
                TotalBoxesForItem = i != null ? i.TotalQty : 0,
                TotalPcsForItem = i != null ? i.PieceQty : 0
            })
            .ToListAsync();

        var groupedData = rawData
            .GroupBy(x => x.Date.Date)
            .Select(g => new WarehouseDailySummaryDto
            {
                Id = g.OrderByDescending(x => x.Id).First().Id,
                Date = g.Key,
                ProductCount = g.Select(x => x.ProductCode).Distinct().Count(x => x != null),
                JobCount = g.Select(x => x.JobNo).Distinct().Count(x => x != null),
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
            .Include(x => x.Items)
            .ThenInclude(i => i.Slots)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (receipt == null)
            return ApiResponse<WarehouseInboundDetailDto>.Fail("Data not found");

        var dto = new WarehouseInboundDetailDto
        {
            Id = receipt.Id,
            Date = receipt.ReceiptDate,
            Items = receipt.Items.Select(item =>
            {
                var slots = new List<int?>(new int?[17]);
                if (item.Slots != null)
                {
                    foreach (var slot in item.Slots)
                    {
                        if (slot.SlotNo >= 1 && slot.SlotNo <= 17)
                        {
                            slots[slot.SlotNo - 1] = slot.Qty;
                        }
                    }
                }

                return new WarehouseInboundDetailItemDto
                {
                    Id = item.Id,
                    ProductCode = item.ProductCode,
                    JobNo = item.JobNo,
                    Location = item.Location,
                    QtyPerBox = item.QtyPerBox ?? 0,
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
               .Include(x => x.Items)
               .ThenInclude(i => i.Slots)
               .FirstOrDefaultAsync(x => x.Id == request.Id.Value);

            if (receipt == null) return ApiResponse<string>.Fail("Receipt not found");

            receipt.ReceiptDate = request.ReceiptDate;
            receipt.Remark = request.Remark;
            receipt.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            receipt = new GoodsReceipt
            {
                Id = Guid.NewGuid(),
                ReceiptDate = request.ReceiptDate,
                Remark = request.Remark,
                CreatedAt = DateTime.UtcNow,
                Items = new List<GoodsReceiptItem>()
            };
            await _context.GoodsReceipts.AddAsync(receipt);
        }

        foreach (var itemDto in request.Items)
        {
            GoodsReceiptItem? item = null;

            if (itemDto.Id.HasValue)
            {
                item = receipt.Items?.FirstOrDefault(x => x.Id == itemDto.Id.Value);
            }

            if (item == null)
            {
                item = new GoodsReceiptItem
                {
                    Id = Guid.NewGuid(),
                    GoodsReceiptId = receipt.Id,
                    ProductCode = itemDto.ProductCode ?? "",
                    JobNo = itemDto.JobNo ?? "",
                    CreatedAt = DateTime.UtcNow,
                    Slots = new List<GoodsReceiptSlot>()
                };

                if (receipt.Items == null) receipt.Items = new List<GoodsReceiptItem>();
                receipt.Items.Add(item);

                await _context.GoodsReceiptItems.AddAsync(item);
            }
            else
            {
                _context.Entry(item).State = EntityState.Modified;
            }

            item.ProductCode = itemDto.ProductCode ?? "";
            item.JobNo = itemDto.JobNo ?? "";
            item.Location = itemDto.Location;
            item.QtyPerBox = itemDto.QtyPerBox;
            item.UpdatedAt = DateTime.UtcNow;

            if (item.Slots != null && item.Slots.Any())
            {
                _context.GoodsReceiptSlots.RemoveRange(item.Slots);
            }

            item.Slots = new List<GoodsReceiptSlot>();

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
                        item.Slots.Add(newSlot);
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
        if (!DateTime.TryParse(date, out var receiptDate))
        {
            return ApiResponse<string>.Fail("Invalid date format.");
        }

        // ตรวจสอบว่ามีใบรับของสำหรับวันนี้แล้วหรือยัง (ป้องกันการสร้างซ้ำซ้อน)
        var existing = await _context.GoodsReceipts
            .FirstOrDefaultAsync(x => x.ReceiptDate.Date == receiptDate.Date);

        if (existing != null)
        {
            // ถ้ามีอยู่แล้ว ก็ส่ง ID เดิมกลับไปเลย
            return ApiResponse<string>.Ok(existing.Id.ToString(), "Receipt for this date already exists.");
        }

        // ถ้ายังไม่มี ก็สร้างใหม่
        var newReceipt = new GoodsReceipt
        {
            Id = Guid.NewGuid(),
            ReceiptDate = receiptDate.Date,
            CreatedAt = DateTime.UtcNow,
            Items = new List<GoodsReceiptItem>()
        };

        await _context.GoodsReceipts.AddAsync(newReceipt);
        await _context.SaveChangesAsync();

        // ส่ง GUID ใหม่ที่เพิ่งสร้างกลับไป
        return ApiResponse<string>.Ok(newReceipt.Id.ToString(), "Empty receipt created successfully.");
    }

    // เพิ่มฟังก์ชัน Delete ใหม่ที่นี่
    public async Task<ApiResponse<string>> DeleteInboundItemAsync(Guid itemId)
    {
        // 1. ค้นหา Item ที่ต้องการลบ พร้อมกับข้อมูล Slots ที่เกี่ยวข้อง
        var itemToDelete = await _context.GoodsReceiptItems
            .Include(i => i.Slots)
            .FirstOrDefaultAsync(i => i.Id == itemId);

        // 2. ตรวจสอบว่ามีข้อมูลหรือไม่
        if (itemToDelete == null)
        {
            return ApiResponse<string>.Fail("Item not found");
        }

        // 3. ลบข้อมูลใน Slots ที่เกี่ยวข้องออกก่อน (ถ้ามี)
        if (itemToDelete.Slots != null && itemToDelete.Slots.Any())
        {
            _context.GoodsReceiptSlots.RemoveRange(itemToDelete.Slots);
        }

        // 4. ลบ Item หลัก
        _context.GoodsReceiptItems.Remove(itemToDelete);

        // 5. บันทึกการเปลี่ยนแปลงลงฐานข้อมูล
        await _context.SaveChangesAsync();

        // 6. ส่งผลลัพธ์ว่าทำสำเร็จ
        return ApiResponse<string>.Ok(itemId.ToString(), "Item deleted successfully");
    }
}
