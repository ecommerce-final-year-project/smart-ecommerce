using Microsoft.EntityFrameworkCore;
using OrderService.Models;

namespace OrderService.Data;

public class OrderDbContext : DbContext
{
    public OrderDbContext(DbContextOptions<OrderDbContext> options) : base(options)
    {
    }

    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasKey(o => o.Id);
            entity.HasIndex(o => o.OrderNumber).IsUnique();
            entity.HasIndex(o => o.UserId);
            entity.HasIndex(o => new { o.UserId, o.IdempotencyKey }).IsUnique();

            entity.Property(o => o.OrderNumber).IsRequired().HasMaxLength(32);
            entity.Property(o => o.IdempotencyKey).HasMaxLength(64);
            entity.Property(o => o.CustomerName).IsRequired().HasMaxLength(100);
            entity.Property(o => o.CustomerEmail).IsRequired().HasMaxLength(150);
            entity.Property(o => o.ShippingAddress).IsRequired().HasMaxLength(300);
            entity.Property(o => o.City).IsRequired().HasMaxLength(80);
            entity.Property(o => o.Phone).IsRequired().HasMaxLength(30);
            entity.Property(o => o.Note).HasMaxLength(300);
            entity.Property(o => o.Status).IsRequired().HasMaxLength(30);
            entity.Property(o => o.TotalAmount).HasPrecision(18, 2);

            entity.HasMany(o => o.Items)
                .WithOne(i => i.Order)
                .HasForeignKey(i => i.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.HasKey(i => i.Id);
            entity.Property(i => i.ProductId).IsRequired().HasMaxLength(300);
            entity.Property(i => i.ProductName).IsRequired().HasMaxLength(300);
            entity.Property(i => i.Brand).HasMaxLength(100);
            entity.Property(i => i.Category).HasMaxLength(100);
            entity.Property(i => i.ImageUrl).HasMaxLength(500);
            entity.Property(i => i.UnitPrice).HasPrecision(18, 2);
        });
    }
}
