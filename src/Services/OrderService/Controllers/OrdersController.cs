using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OrderService.Data;
using OrderService.DTOs;
using OrderService.Models;
using OrderService.Services;

namespace OrderService.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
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
        var userId = GetUserId();
        var authHeader = Request.Headers.Authorization.ToString();
        if (userId is null || string.IsNullOrWhiteSpace(authHeader))
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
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

        var customerName = User.FindFirstValue("name")
            ?? User.FindFirstValue(ClaimTypes.Name)
            ?? string.Empty;
        var customerEmail = User.FindFirstValue("email")
            ?? User.FindFirstValue(ClaimTypes.Email)
            ?? string.Empty;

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
            CustomerName = customerName,
            CustomerEmail = customerEmail,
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
        await _dbContext.SaveChangesAsync(ct);

        await _basketClient.ClearBasketAsync(authHeader, ct);

        var dto = MapToDto(order);
        return CreatedAtAction(nameof(GetOrderById), new { id = order.Id }, dto);
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<OrderDto>>> GetMyOrders(CancellationToken ct)
    {
        var userId = GetUserId();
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
        var userId = GetUserId();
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
        var userId = GetUserId();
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

    private Guid? GetUserId()
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return Guid.TryParse(raw, out var userId) ? userId : null;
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
