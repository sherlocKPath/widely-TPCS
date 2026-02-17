using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context; // แก้ Namespace ให้ตรงกับไฟล์ DbContext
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
        // 1. Query จาก Header (GoodsReceipt)
        var query = _context.GoodsReceipts.Include(x => x.Items).AsQueryable();

        // 2. Filter Date
        if (filter.StartDate.HasValue)
        {
            query = query.Where(x => x.ReceiptDate >= filter.StartDate.Value.Date);
        }
        if (filter.EndDate.HasValue)
        {
            query = query.Where(x => x.ReceiptDate <= filter.EndDate.Value.Date);
        }

        // 3. ดึงข้อมูลดิบออกมาก่อน เพื่อเลี่ยงข้อจำกัด GroupBy ของ EF Core กับ MySQL ในบางกรณีที่ซับซ้อน
        // หรือถ้าข้อมูลเยอะมากจริงๆ อาจต้องใช้ Raw SQL หรือ View ช่วย แต่เบื้องต้นใช้วิธีนี้ก่อน
        var rawData = await query
            .SelectMany(h => h.Items.DefaultIfEmpty(), (h, i) => new
            {
                Date = h.ReceiptDate,
                ProductCode = i != null ? i.ProductCode : null,
                JobNo = i != null ? i.JobNo : null,
                TotalQty = i != null ? i.TotalQty : 0, // ยอดรวมชิ้น (หรือใช้ PieceQty ตามความหมายธุรกิจ)
                QtyPerBox = i != null ? i.QtyPerBox : 1
            })
            .ToListAsync();

        // 4. Group by Date & Calculate (In Memory)
        var groupedData = rawData
            .GroupBy(x => x.Date.Date)
            .Select(g => new WarehouseDailySummaryDto
            {
                Date = g.Key,
                ProductCount = g.Where(x => !string.IsNullOrEmpty(x.ProductCode)).Select(x => x.ProductCode).Distinct().Count(),
                JobCount = g.Where(x => !string.IsNullOrEmpty(x.JobNo)).Select(x => x.JobNo).Distinct().Count(),
                TotalPcs = g.Sum(x => x.TotalQty ?? 0),
                // คำนวณกล่อง: TotalQty / QtyPerBox (ปัดเศษขึ้น)
                TotalBoxes = g.Sum(x =>
                {
                    var qty = x.TotalQty ?? 0;
#pragma warning disable CS8629 // Nullable value type may be null.
                    var perBox = (x.QtyPerBox ?? 0) > 0 ? x.QtyPerBox.Value : 1;
#pragma warning restore CS8629 // Nullable value type may be null.
                    return (int)Math.Ceiling((double)qty / perBox);
                })
            })
            .OrderByDescending(x => x.Date)
            .ToList();

        // 5. Manual Pagination
        var totalCount = groupedData.Count;
        var items = groupedData
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToList();

        return new PaginatedResult<WarehouseDailySummaryDto>(
            items,
            totalCount,
            filter.Page,
            filter.PageSize
        );
    }
}