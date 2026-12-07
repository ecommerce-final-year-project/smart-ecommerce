using BasketService.DTOs;
using BasketService.Models;
using BasketService.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SharedKernel.Authentication;

namespace BasketService.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BasketController : ControllerBase
{
    private readonly IBasketService _basketService;
    private readonly ICatalogClient _catalogClient;

    public BasketController(IBasketService basketService, ICatalogClient catalogClient)
    {
        _basketService = basketService;
        _catalogClient = catalogClient;
    }

    [HttpGet]
    public async Task<ActionResult<CustomerBasket>> GetBasket()
    {
        var userId = User.GetUserIdString();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        var basket = await _basketService.GetBasketAsync(userId);
        return Ok(basket);
    }

    [HttpPost("items")]
    public async Task<ActionResult<CustomerBasket>> AddItem([FromBody] AddBasketItemRequest request, CancellationToken ct)
    {
        var userId = User.GetUserIdString();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        CatalogProductDto? product;
        try
        {
            product = await _catalogClient.GetProductByIdAsync(request.ProductId.Trim(), ct);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                message = "Katalog servisine şu anda ulaşılamıyor. Lütfen daha sonra tekrar deneyin."
            });
        }

        if (product is null)
        {
            return NotFound(new { message = "Ürün katalogda bulunamadı." });
        }

        if (product.LowestPrice is null or <= 0 || double.IsNaN(product.LowestPrice.Value))
        {
            return BadRequest(new
            {
                message = "Bu ürün için geçerli bir fiyat bilgisi bulunmadığından sepete eklenemez."
            });
        }

        var basket = await _basketService.AddItemAsync(userId, product, request.Quantity);
        return Ok(basket);
    }

    [HttpPut("items")]
    public async Task<ActionResult<CustomerBasket>> UpdateItemQuantity([FromBody] UpdateBasketItemQuantityRequest request)
    {
        var userId = User.GetUserIdString();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        var basket = await _basketService.UpdateItemQuantityAsync(userId, request);
        return Ok(basket);
    }

    // MongoDB ürün kimlikleri '/' içerdiği için productId query parametresi olarak alınır.
    [HttpDelete("items")]
    public async Task<ActionResult<CustomerBasket>> RemoveItem([FromQuery] string productId)
    {
        var userId = User.GetUserIdString();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        if (string.IsNullOrWhiteSpace(productId))
        {
            return BadRequest(new { message = "Ürün kimliği boş olamaz." });
        }

        var basket = await _basketService.RemoveItemAsync(userId, productId);
        return Ok(basket);
    }

    [HttpDelete]
    public async Task<ActionResult<CustomerBasket>> ClearBasket()
    {
        var userId = User.GetUserIdString();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        await _basketService.ClearBasketAsync(userId);
        return Ok(new CustomerBasket { UserId = userId });
    }
}
