using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities; // เพิ่ม using Entities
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

    public async Task<PaginatedResult<WarehouseDailySummaryDto>> GetDailyInboundSummaryAsync(WarehouseInboundFilterRequest filter)
    {
        // ... (ส่วน Query นี้ไม่มี Warning ที่แจ้งมา ดูโอเคแล้ว) ...
        var query = _context.GoodsReceipts.Include(x => x.Items).AsQueryable();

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
                TotalQty = i != null ? i.TotalQty : 0,
                QtyPerBox = i != null ? i.QtyPerBox : 1
            })
            .ToListAsync();

        var groupedData = rawData
            .GroupBy(x => x.Date.Date)
            .Select(g => new WarehouseDailySummaryDto
            {
                Id = g.First().Id,
                Date = g.Key,
                ProductCount = g.Where(x => !string.IsNullOrEmpty(x.ProductCode)).Select(x => x.ProductCode).Distinct().Count(),
                JobCount = g.Where(x => !string.IsNullOrEmpty(x.JobNo)).Select(x => x.JobNo).Distinct().Count(),
                TotalPcs = g.Sum(x => x.TotalQty ?? 0),
                TotalBoxes = g.Sum(x =>
                {
                    var qty = x.TotalQty ?? 0;
                    var perBox = (x.QtyPerBox ?? 0) > 0 ? x.QtyPerBox.Value : 1;
                    return (int)Math.Ceiling((double)qty / perBox);
                })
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

    public async Task<ApiResponse<WarehouseInboundDetailDto>> GetInboundDetailAsync(Guid id)
    {
        // แก้ Warning 1: ใช้ ? เพื่อบอกว่า receipt อาจจะ null ได้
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
                    Location = item.Location, // ถ้า Location ใน Entity เป็น nullable ก็โอเค
                    QtyPerBox = item.QtyPerBox ?? 0,
                    Slots = slots
                };
            }).ToList()
        };

        return ApiResponse<WarehouseInboundDetailDto>.Ok(dto);
    }

    public async Task<ApiResponse<string>> SaveInboundAsync(WarehouseInboundSaveRequest request)
    {
        // แก้ Warning 1 (ซ้ำ): ใช้ ? เพราะ FirstOrDefault อาจคืนค่า null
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
            // แก้ Warning 2: ประกาศตัวแปรเป็น nullable
            GoodsReceiptItem? item = null;

            if (itemDto.Id.HasValue)
            {
                // แก้ Warning 3: ใช้ ?. และ handle null กรณีหาไม่เจอ
                // receipt.Items ไม่น่าจะ null เพราะเรา new List ไว้แล้วตอน create หรือ include มา
                item = receipt.Items?.FirstOrDefault(x => x.Id == itemDto.Id.Value);
            }

            if (item == null)
            {
                item = new GoodsReceiptItem
                {
                    Id = Guid.NewGuid(),
                    GoodsReceiptId = receipt.Id,
                    // ใส่ค่า Default เพื่อแก้ Warning เรื่อง Required Member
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

            // แก้ Warning 4: จัดการค่า Null ก่อน Assign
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
}