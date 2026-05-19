using Microsoft.EntityFrameworkCore;
using TPCS.Api.DataAccess.Entities;

namespace TPCS.Api.DataAccess.Context;

public class ThepvimolDbContext : DbContext
{
    public ThepvimolDbContext(DbContextOptions<ThepvimolDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<VwOrder> VwOrders { get; set; }

    public virtual DbSet<VwProduct> VwProducts { get; set; }

    public virtual DbSet<VwInventoryLot> VwInventoryLots { get; set; }

    public virtual DbSet<VwStockLocation> VwStockLocations { get; set; }

    public virtual DbSet<VwLocationItem> VwLocationItems { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<VwOrder>(entity =>
        {
            entity.HasKey(e => e.Id);

            entity.ToView("vw_order");

            entity.Property(e => e.Id)
                .HasColumnName("id");

            entity.Property(e => e.JobNo)
                .HasMaxLength(20)
                .HasColumnName("job_no");

            entity.Property(e => e.OrderDate)
                .HasColumnName("order_date");

            entity.Property(e => e.OrderQty)
                .HasColumnName("order_qty");

            entity.Property(e => e.ProductCode)
                .HasMaxLength(20)
                .HasColumnName("product_code");

            entity.Property(e => e.FinishFlag)
                .HasMaxLength(1)
                .HasColumnName("finish_flag");

            entity.Property(e => e.ConfirmFlag)
                .HasMaxLength(1)
                .HasColumnName("confirm_flag");

            entity.Property(e => e.MaterialCode)
                .HasMaxLength(20)
                .HasColumnName("mat_code");

            entity.Property(e => e.MatRollLenght)
                .HasColumnName("mat_roll_lenght");

            entity.Property(e => e.MatRollQty)
                .HasColumnName("mat_roll_qty");

            entity.Property(e => e.MolCode)
                .HasMaxLength(20)
                .HasColumnName("mol_code");

            entity.Property(e => e.MolLenght)
                .HasColumnName("mol_lenght");

            entity.Property(e => e.MolPiece)
                .HasColumnName("mol_piece");

            entity.Property(e => e.FrameLength)
                .HasColumnName("frame_length");

            entity.Property(e => e.FinVacQty)
                .HasColumnName("fin_vac_qty");

            entity.Property(e => e.FinCutQty)
                .HasColumnName("fin_cut_qty");

            entity.Property(e => e.FinKaeQty)
                .HasColumnName("fin_kae_qty");
        });

        modelBuilder.Entity<VwProduct>(entity =>
        {
            entity.HasKey(e => e.ProductCode);

            entity.ToView("vw_product");

            entity.Property(e => e.ProductCode)
                .HasMaxLength(20)
                .HasColumnName("product_code");

            entity.Property(e => e.ProductName)
                .HasMaxLength(50)
                .HasColumnName("product_name");

            entity.Property(e => e.ProductShortName)
                .HasMaxLength(20)
                .HasColumnName("product_short_name");

            entity.Property(e => e.Width)
                .HasColumnName("width");

            entity.Property(e => e.Length)
                .HasColumnName("length");

            entity.Property(e => e.Height)
                .HasColumnName("height");

            entity.Property(e => e.Thickness)
                .HasColumnName("thickness");

            entity.Property(e => e.Weight)
                .HasColumnName("weight");

            entity.Property(e => e.Color)
                .HasMaxLength(3)
                .HasColumnName("color");
        });

        modelBuilder.Entity<VwInventoryLot>(entity =>
        {
            entity.HasNoKey();

            entity.ToView("vw_inventory_lot");

            entity.Property(e => e.ItemCode)
                .HasMaxLength(20)
                .HasColumnName("item_code");

            entity.Property(e => e.LocationCode)
                .HasMaxLength(20)
                .HasColumnName("location_code");

            entity.Property(e => e.LotNo)
                .HasMaxLength(20)
                .HasColumnName("lot_no");

            entity.Property(e => e.SeqNo)
                .HasMaxLength(20)
                .HasColumnName("seq_no");

            entity.Property(e => e.StartStockQty)
                .HasColumnName("start_stock_qty");

            entity.Property(e => e.CurrentStockQty)
                .HasColumnName("current_stock_qty");
        });

        modelBuilder.Entity<VwStockLocation>(entity =>
        {
            entity.HasKey(e => e.LocationCode);

            entity.ToView("vw_stock_location");

            entity.Property(e => e.LocationCode)
                .HasMaxLength(20)
                .HasColumnName("location_code");

            entity.Property(e => e.LocationName)
                .HasMaxLength(50)
                .HasColumnName("location_name");
        });

        modelBuilder.Entity<VwLocationItem>(entity =>
        {
            entity.HasNoKey();

            entity.ToView("vw_location_item");

            entity.Property(e => e.ItemCode)
                .HasMaxLength(20)
                .HasColumnName("item_code");

            entity.Property(e => e.LocationCode)
                .HasMaxLength(20)
                .HasColumnName("location_code");

            entity.Property(e => e.LocationName)
                .HasMaxLength(50)
                .HasColumnName("location_name");

            entity.Property(e => e.CurrentStockQty)
                .HasColumnName("current_stock_qty");
        });
    }
}
