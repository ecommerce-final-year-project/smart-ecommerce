using System.Collections.Concurrent;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using OrderService.Data;
using OrderService.DTOs;
using OrderService.Models;
using OrderService.Services;
using SharedKernel.Authentication;

namespace OrderService.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private static readonly ConcurrentDictionary<Guid, SemaphoreSlim> UserOrderLocks = new();

    private readonly OrderDbContext _dbContext;
    private readonly IBasketClient _basketClient;

    public OrdersController(OrderDbContext dbContext, IBasketClient basketClient)
    {
        _dbContext = dbContext;
        _basketClient = basketClient;
    }

    [HttpPost]
    public async Task<ActionResult<OrderDto>> CreateOrder([FromBody] CreateOrderRequest request, CancellationToken ct)
    {
        var userId = User.GetUserGuid();
        var authHeader = Request.Headers.Authorization.ToString();
        if (userId is null || string.IsNullOrWhiteSpace(authHeader))
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        var rawIdempotencyKey = Request.Headers["Idempotency-Key"].FirstOrDefault()?.Trim();
        if (!string.IsNullOrEmpty(rawIdempotencyKey) && rawIdempotencyKey.Length > 64)
        {
            return BadRequest(new { message = "Idempotency-Key en fazla 64 karakter olabilir." });
        }

        var idempotencyKey = string.IsNullOrWhiteSpace(rawIdempotencyKey) ? null : rawIdempotencyKey;

        var userLock = UserOrderLocks.GetOrAdd(userId.Value, _ => new SemaphoreSlim(1, 1));
        await userLock.WaitAsync(ct);

        try
        {
            if (idempotencyKey is not null)
            {
                var existingOrder = await _dbContext.Orders
                    .AsNoTracking()
                    .Include(o => o.Items)
                    .FirstOrDefaultAsync(
                        o => o.UserId == userId.Value && o.IdempotencyKey == idempotencyKey,
                        ct);

                if (existingOrder is not null)
                {
                    return Ok(MapToDto(existingOrder));
                }
            }

            BasketClientResponseDto? basket;
            try
            {
                basket = await _basketClient.GetBasketAsync(authHeader, ct);
            }
            catch (Exception)
            {
                return StatusCode(StatusCodes.Status503ServiceUnavailable, new
                {
                    message = "Sepet servisine şu anda ulaşılamıyor. Lütfen daha sonra tekrar deneyin."
                });
            }

            if (basket is null || basket.Items.Count == 0)
            {
                return BadRequest(new { message = "Sepetiniz boş olduğu için sipariş oluşturulamadı." });
            }

            if (basket.Items.Any(i => i.UnitPrice <= 0 || i.Quantity <= 0))
            {
                return BadRequest(new
                {
                    message = "Sepetinizde geçersiz fiyatlı ürün bulunuyor. Lütfen sepetinizi kontrol edin."
                });
            }

            var orderItems = basket.Items.Select(item => new OrderItem
            {
                ProductId = item.ProductId,
                ProductName = item.ProductName,
                Brand = item.Brand,
                Category = item.Category,
                ImageUrl = item.ImageUrl,
                UnitPrice = item.UnitPrice,
                Quantity = item.Quantity
            }).ToList();

            var totalAmount = orderItems.Sum(i => i.UnitPrice * i.Quantity);

            var order = new Order
            {
                OrderNumber = $"ORD-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
                UserId = userId.Value,
                IdempotencyKey = idempotencyKey,
                CustomerName = User.GetUserFullName(),
                CustomerEmail = User.GetUserEmail(),
                ShippingAddress = request.ShippingAddress.Trim(),
                City = request.City.Trim(),
                Phone = request.Phone.Trim(),
                Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim(),
                Status = "Confirmed",
                TotalAmount = totalAmount,
                CreatedAt = DateTime.UtcNow,
                Items = orderItems
            };

            _dbContext.Orders.Add(order);

            try
            {
                await _dbContext.SaveChangesAsync(ct);
            }
            catch (DbUpdateException ex) when (
                idempotencyKey is not null &&
                ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
            {
                var existing = await _dbContext.Orders
                    .AsNoTracking()
                    .Include(o => o.Items)
                    .FirstOrDefaultAsync(
                        o => o.UserId == userId.Value && o.IdempotencyKey == idempotencyKey,
                        ct);

                if (existing is not null)
                {
                    return Ok(MapToDto(existing));
                }

                throw;
            }

            await _basketClient.ClearBasketAsync(authHeader, ct);

            var dto = MapToDto(order);
            return CreatedAtAction(nameof(GetOrderById), new { id = order.Id }, dto);
        }
        finally
        {
            userLock.Release();
        }
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<OrderDto>>> GetMyOrders(CancellationToken ct)
    {
        var userId = User.GetUserGuid();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        var orders = await _dbContext.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Where(o => o.UserId == userId.Value)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(ct);

        return Ok(orders.Select(MapToDto).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<OrderDto>> GetOrderById(Guid id, CancellationToken ct)
    {
        var userId = User.GetUserGuid();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        var order = await _dbContext.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id && o.UserId == userId.Value, ct);

        if (order is null)
        {
            return NotFound(new { message = "Sipariş bulunamadı." });
        }

        return Ok(MapToDto(order));
    }

    [HttpPost("{id:guid}/cancel")]
    public async Task<ActionResult<OrderDto>> CancelOrder(Guid id, CancellationToken ct)
    {
        var userId = User.GetUserGuid();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        var order = await _dbContext.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id && o.UserId == userId.Value, ct);

        if (order is null)
        {
            return NotFound(new { message = "Sipariş bulunamadı." });
        }

        if (!string.Equals(order.Status, "Confirmed", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Yalnızca onaylanmış durumdaki siparişler iptal edilebilir." });
        }

        order.Status = "Cancelled";
        await _dbContext.SaveChangesAsync(ct);

        return Ok(MapToDto(order));
    }

    private static OrderDto MapToDto(Order order)
    {
        var items = order.Items
            .Select(i => new OrderItemDto(
                i.Id,
                i.ProductId,
                i.ProductName,
                i.Brand,
                i.Category,
                i.ImageUrl,
                i.UnitPrice,
                i.Quantity,
                i.UnitPrice * i.Quantity))
            .ToList();

        return new OrderDto(
            order.Id,
            order.OrderNumber,
            order.Status,
            order.TotalAmount,
            order.ShippingAddress,
            order.City,
            order.Phone,
            order.Note,
            order.CreatedAt,
            items);
    }
}
