using System.Security.Claims;
using BasketService.DTOs;
using BasketService.Models;
using BasketService.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BasketService.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BasketController : ControllerBase
{
    private readonly IBasketService _basketService;

    public BasketController(IBasketService basketService)
    {
        _basketService = basketService;
    }

    [HttpGet]
    public async Task<ActionResult<CustomerBasket>> GetBasket()
    {
        var userId = GetUserId();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        var basket = await _basketService.GetBasketAsync(userId);
        return Ok(basket);
    }

    [HttpPost("items")]
    public async Task<ActionResult<CustomerBasket>> AddItem([FromBody] AddBasketItemRequest request)
    {
        var userId = GetUserId();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        var basket = await _basketService.AddItemAsync(userId, request);
        return Ok(basket);
    }

    [HttpPut("items")]
    public async Task<ActionResult<CustomerBasket>> UpdateItemQuantity([FromBody] UpdateBasketItemQuantityRequest request)
    {
        var userId = GetUserId();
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
        var userId = GetUserId();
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
        var userId = GetUserId();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        await _basketService.ClearBasketAsync(userId);
        return Ok(new CustomerBasket { UserId = userId });
    }

    private string? GetUserId()
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return string.IsNullOrWhiteSpace(raw) ? null : raw.Trim();
    }
}
