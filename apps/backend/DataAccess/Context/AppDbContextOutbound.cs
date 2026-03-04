using Microsoft.EntityFrameworkCore;
using TPCS.Api.DataAccess.Entities;

namespace TPCS.Api.DataAccess.Context;

/// <summary>
/// Partial extension of AppDbContext to add Warehouse Outbound (GoodsIssue) entities.
/// Kept separate so it does not get overwritten by the EF Core scaffold command.
///
/// Requires MySQL tables (run SQL script in docs/sql/warehouse_outbound.sql):
///   - goods_issue
///   - goods_issue_item
/// </summary>
public partial class AppDbContext
{
    public virtual DbSet<GoodsIssue> GoodsIssues { get; set; }

    public virtual DbSet<GoodsIssueItem> GoodsIssueItems { get; set; }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder)
    {
        // goods_issue table
        modelBuilder.Entity<GoodsIssue>(entity =>
        {
            entity.ToTable("goods_issue");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id").HasColumnType("char(36)");
            entity.Property(e => e.IssueDate).HasColumnName("issue_date");
            entity.Property(e => e.Remark).HasColumnName("remark").HasMaxLength(500);
            entity.Property(e => e.CreatedAt).HasColumnName("created_at");
            entity.Property(e => e.CreatedBy).HasColumnName("created_by").HasMaxLength(100);
            entity.Property(e => e.UpdatedAt).HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy).HasColumnName("updated_by").HasMaxLength(100);

            entity.HasMany(e => e.GoodsIssueItems)
                  .WithOne(i => i.GoodsIssue)
                  .HasForeignKey(i => i.GoodsIssueId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // goods_issue_item table
        modelBuilder.Entity<GoodsIssueItem>(entity =>
        {
            entity.ToTable("goods_issue_item");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id").HasColumnType("char(36)");
            entity.Property(e => e.GoodsIssueId).HasColumnName("goods_issue_id").HasColumnType("char(36)");
            entity.Property(e => e.ProductCode).HasColumnName("product_code").HasMaxLength(50);
            entity.Property(e => e.JobOrderId).HasColumnName("job_order_id").HasColumnType("char(36)");
            entity.Property(e => e.Location).HasColumnName("location").HasMaxLength(100);
            entity.Property(e => e.TotalQty).HasColumnName("total_qty");
            entity.Property(e => e.QtyPerBox).HasColumnName("qty_per_box");
            entity.Property(e => e.PieceQty).HasColumnName("piece_qty");
            entity.Property(e => e.Remark).HasColumnName("remark").HasMaxLength(500);
            entity.Property(e => e.CreatedAt).HasColumnName("created_at");
            entity.Property(e => e.CreatedBy).HasColumnName("created_by").HasMaxLength(100);
            entity.Property(e => e.UpdatedAt).HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy).HasColumnName("updated_by").HasMaxLength(100);

            entity.HasOne(e => e.GoodsIssue)
                  .WithMany(g => g.GoodsIssueItems)
                  .HasForeignKey(e => e.GoodsIssueId);

            entity.HasOne(e => e.JobOrder)
                  .WithMany()
                  .HasForeignKey(e => e.JobOrderId)
                  .OnDelete(DeleteBehavior.SetNull);
        });
    }
}
