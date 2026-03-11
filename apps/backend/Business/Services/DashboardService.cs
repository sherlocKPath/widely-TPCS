using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DTOs.Dashboard;

namespace TPCS.Api.Business.Services;

public class DashboardService : IDashboardService
{
    private readonly AppDbContext _context;

    public DashboardService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<DashboardSummaryDto> GetSummaryAsync(DateOnly? date = null)
    {
        var targetDate = date ?? DateOnly.FromDateTime(DateTime.Today);

        var jobOrders = await GetJobOrderSummaryAsync();
        var molding = await GetMoldingSummaryAsync(targetDate);
        var warehouse = await GetWarehouseSummaryAsync(targetDate);
        var activity = await GetProductionActivitySummaryAsync(targetDate);

        return new DashboardSummaryDto
        {
            Date = targetDate,
            JobOrders = jobOrders,
            Molding = molding,
            Warehouse = warehouse,
            Activity = activity,
        };
    }

    // --- Job Orders: all active (not cancelled), grouped by status ---
    private async Task<JobOrderSummary> GetJobOrderSummaryAsync()
    {
        var statusGroups = await _context.JobOrders
            .Where(j => !j.IsCancelled)
            .GroupBy(j => j.JobStatus)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        var total = statusGroups.Sum(g => g.Count);
        var pendingMat = statusGroups.FirstOrDefault(g => g.Status == "PENDING_MAT")?.Count ?? 0;
        var matIssued = statusGroups.FirstOrDefault(g => g.Status == "MAT_ISSUED")?.Count ?? 0;
        var inProd = total - pendingMat - matIssued;

        return new JobOrderSummary
        {
            Total = total,
            PendingMat = pendingMat,
            MatIssued = matIssued,
            InProduction = inProd < 0 ? 0 : inProd,
        };
    }

    // --- Molding: ProductionRecord entries where ProductionOrder.ProductionDate = targetDate ---
    private async Task<MoldingSummary> GetMoldingSummaryAsync(DateOnly targetDate)
    {
        var records = await _context.ProductionRecords
            .Include(r => r.ProductionOrder)
            .Where(r => r.ProductionOrder != null
                        && r.ProductionOrder.ProductionDate == targetDate)
            .Select(r => new { r.QtyA, r.QtyB })
            .ToListAsync();

        return new MoldingSummary
        {
            TotalRolls = records.Count,
            TotalBoxes = records.Sum(r => (r.QtyA ?? 0) + (r.QtyB ?? 0)),
        };
    }

    // --- Warehouse Inbound: GoodsReceipt where ReceiptDate = targetDate ---
    private async Task<WarehouseSummary> GetWarehouseSummaryAsync(DateOnly targetDate)
    {
        var items = await _context.GoodsReceipts
            .Where(r => r.ReceiptDate == targetDate)
            .SelectMany(r => r.GoodsReceiptItems)
            .Select(i => new { i.ProductCode, i.TotalQty, i.PieceQty })
            .ToListAsync();

        return new WarehouseSummary
        {
            TotalBoxes = items.Sum(i => i.TotalQty ?? 0),
            TotalPieces = items.Sum(i => i.PieceQty ?? 0),
            ProductCount = items.Select(i => i.ProductCode).Distinct().Count(),
        };
    }

    // --- Active Production Orders (Molding currently running) ---
    public async Task<List<ActiveProductionOrderDto>> GetActiveProductionOrdersAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.Today);
        var now = TimeOnly.FromDateTime(DateTime.Now);

        var activeOrders = await _context.ProductionOrders
            .Include(po => po.JobOrder)
            .Include(po => po.Machine)
            .Include(po => po.Shift)
            .Where(po => po.ProductionDate == today
                         && po.StartTime <= now
                         && po.EndTime >= now)
            .Select(po => new ActiveProductionOrderDto
            {
                Id = po.Id,
                JobNo = po.JobOrder != null ? po.JobOrder.JobNo : "",
                ProductCode = po.JobOrder != null ? po.JobOrder.ProductCode : "",
                MaterialCode = po.JobOrder != null ? po.JobOrder.MaterialCode : null,
                ProductionDate = po.ProductionDate,
                MachineCode = po.Machine.MachineCode,
                ShiftName = po.Shift != null ? po.Shift.Name : "",
                StartTime = po.StartTime,
                EndTime = po.EndTime
            })
            .ToListAsync();

        return activeOrders;
    }

    // --- Demold & Cutting items for targetDate ---
    private async Task<ProductionActivitySummary> GetProductionActivitySummaryAsync(DateOnly targetDate)
    {
        var demoldCount = await _context.DemoldItems
            .Include(di => di.Demold)
            .Where(di => di.Demold != null && di.Demold.DemoldDate == targetDate)
            .CountAsync();

        var cuttingCount = await _context.CuttingItems
            .Include(ci => ci.Cutting)
            .Where(ci => ci.Cutting != null && ci.Cutting.CuttingDate == targetDate)
            .CountAsync();

        return new ProductionActivitySummary
        {
            DemoldJobCount = demoldCount,
            CuttingJobCount = cuttingCount,
        };
    }
}
