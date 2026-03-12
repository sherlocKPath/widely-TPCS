using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Warehouse;

namespace TPCS.Api.Business.Services;

public class WarehouseOutboundService : IWarehouseOutboundService
{
    private readonly AppDbContext _context;

    public WarehouseOutboundService(AppDbContext context)
    {
        _context = context;
    }

    // --- List (Daily Summary) ---
    public async Task<PaginatedResult<WarehouseOutboundSummaryDto>> GetDailyOutboundSummaryAsync(WarehouseOutboundFilterRequest filter)
    {
        var query = _context.GoodsIssues.AsQueryable();

        if (filter.StartDate.HasValue)
            query = query.Where(x => x.IssueDate >= DateOnly.FromDateTime(filter.StartDate.Value));
        if (filter.EndDate.HasValue)
            query = query.Where(x => x.IssueDate <= DateOnly.FromDateTime(filter.EndDate.Value));

        var rawData = await query
            .SelectMany(h => h.GoodsIssueItems.DefaultIfEmpty(), (h, i) => new
            {
                h.Id,
                Date = h.IssueDate,
                ProductCode = i != null ? i.ProductCode : null,
                JobOrderId = i != null ? i.JobOrderId : (Guid?)null,
                TotalQty = i != null ? i.TotalQty : 0,
                PieceQty = i != null ? i.PieceQty : 0,
            })
            .ToListAsync();

        var groupedData = rawData
            .GroupBy(x => x.Date)
            .Select(g => new WarehouseOutboundSummaryDto
            {
                Id = g.OrderByDescending(x => x.Id).First().Id,
                Date = g.Key.ToDateTime(TimeOnly.MinValue),
                ProductCount = g.Select(x => x.ProductCode).Distinct().Count(x => x != null),
                JobCount = g.Select(x => x.JobOrderId).Distinct().Count(x => x != null),
                TotalBoxes = g.Sum(x => x.TotalQty ?? 0),
                TotalPcs = g.Sum(x => x.PieceQty ?? 0),
            })
            .OrderByDescending(x => x.Date)
            .ToList();

        var totalCount = groupedData.Count;
        var items = groupedData
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToList();

        return new PaginatedResult<WarehouseOutboundSummaryDto>
        {
            Items = items,
            TotalCount = totalCount,
            Page = filter.Page,
            PageSize = filter.PageSize,
            TotalPages = (int)Math.Ceiling(totalCount / (double)filter.PageSize),
        };
    }

    // --- Detail ---
    public async Task<WarehouseOutboundDetailDto?> GetOutboundDetailAsync(Guid id)
    {
        var issue = await _context.GoodsIssues
            .Include(x => x.GoodsIssueItems).ThenInclude(i => i.JobOrder)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (issue == null) return null;

        return new WarehouseOutboundDetailDto
        {
            Id = issue.Id,
            Date = issue.IssueDate.ToDateTime(TimeOnly.MinValue),
            Remark = issue.Remark,
            Items = issue.GoodsIssueItems.Select(item => new WarehouseOutboundDetailItemDto
            {
                Id = item.Id,
                ProductCode = item.ProductCode,
                JobOrderId = item.JobOrderId,
                JobNo = item.JobOrder?.JobNo,
                Location = item.Location,
                QtyPerBox = item.QtyPerBox,
                TotalQty = item.TotalQty,
                PieceQty = item.PieceQty,
                Remark = item.Remark,
            }).ToList(),
        };
    }

    // --- Save (Create or Update) ---
    public async Task<Guid> SaveOutboundAsync(WarehouseOutboundSaveRequest request, string? createdBy)
    {
        GoodsIssue? issue;

        if (request.Id.HasValue && request.Id.Value != Guid.Empty)
        {
            issue = await _context.GoodsIssues
                .Include(x => x.GoodsIssueItems)
                .FirstOrDefaultAsync(x => x.Id == request.Id.Value)
                ?? throw new KeyNotFoundException("ไม่พบรายการเบิกสินค้า");

            issue.IssueDate = DateOnly.FromDateTime(request.IssueDate);
            issue.Remark = request.Remark;
            issue.UpdatedAt = DateTime.UtcNow;
            issue.UpdatedBy = createdBy;
        }
        else
        {
            issue = new GoodsIssue
            {
                Id = Guid.NewGuid(),
                IssueDate = DateOnly.FromDateTime(request.IssueDate),
                Remark = request.Remark,
                CreatedAt = DateTime.UtcNow,
                CreatedBy = createdBy,
            };
            await _context.GoodsIssues.AddAsync(issue);
        }

        // Sync items
        foreach (var itemDto in request.Items)
        {
            GoodsIssueItem? item = null;

            if (itemDto.Id.HasValue)
                item = issue.GoodsIssueItems?.FirstOrDefault(x => x.Id == itemDto.Id.Value);

            if (item == null)
            {
                item = new GoodsIssueItem
                {
                    Id = Guid.NewGuid(),
                    GoodsIssueId = issue.Id,
                    CreatedAt = DateTime.UtcNow,
                    CreatedBy = createdBy,
                };
                issue.GoodsIssueItems ??= new List<GoodsIssueItem>();
                issue.GoodsIssueItems.Add(item);
                await _context.GoodsIssueItems.AddAsync(item);
            }

            item.ProductCode = itemDto.ProductCode;
            item.JobOrderId = itemDto.JobOrderId;
            item.Location = itemDto.Location;
            item.QtyPerBox = itemDto.QtyPerBox;
            item.TotalQty = itemDto.TotalQty;
            // Auto-calculate PieceQty from TotalQty × QtyPerBox if not explicitly provided
            item.PieceQty = itemDto.PieceQty ?? (itemDto.TotalQty > 0 ? itemDto.TotalQty * itemDto.QtyPerBox : null);
            item.Remark = itemDto.Remark;
            item.UpdatedAt = DateTime.UtcNow;
            item.UpdatedBy = createdBy;
        }

        await _context.SaveChangesAsync();
        return issue.Id;
    }

    // --- Create Empty ---
    public async Task<Guid> CreateEmptyOutboundAsync(DateTime date, string? createdBy)
    {
        var issueDate = DateOnly.FromDateTime(date);

        var existing = await _context.GoodsIssues.FirstOrDefaultAsync(x => x.IssueDate == issueDate);
        if (existing != null) return existing.Id;

        var newIssue = new GoodsIssue
        {
            Id = Guid.NewGuid(),
            IssueDate = issueDate,
            CreatedAt = DateTime.UtcNow,
            CreatedBy = createdBy,
        };
        await _context.GoodsIssues.AddAsync(newIssue);
        await _context.SaveChangesAsync();
        return newIssue.Id;
    }

    // --- Delete Item ---
    public async Task DeleteOutboundItemAsync(Guid itemId)
    {
        var item = await _context.GoodsIssueItems.FindAsync(itemId)
            ?? throw new KeyNotFoundException("ไม่พบรายการสินค้า");

        _context.GoodsIssueItems.Remove(item);
        await _context.SaveChangesAsync();
    }

    // --- Delete Outbound (header + all items) ---
    public async Task DeleteOutboundAsync(Guid id)
    {
        var issue = await _context.GoodsIssues
            .Include(x => x.GoodsIssueItems)
            .FirstOrDefaultAsync(x => x.Id == id)
            ?? throw new KeyNotFoundException("ไม่พบรายการเบิกสินค้า");

        _context.GoodsIssueItems.RemoveRange(issue.GoodsIssueItems);
        _context.GoodsIssues.Remove(issue);
        await _context.SaveChangesAsync();
    }
}
