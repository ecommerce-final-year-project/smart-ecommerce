using System.Text.Json;
using BasketService.DTOs;
using BasketService.Models;
using StackExchange.Redis;

namespace BasketService.Services;

public interface IBasketService
{
    Task<CustomerBasket> GetBasketAsync(string userId);
    Task<CustomerBasket> AddItemAsync(string userId, AddBasketItemRequest request);
    Task<CustomerBasket> UpdateItemQuantityAsync(string userId, UpdateBasketItemQuantityRequest request);
    Task<CustomerBasket> RemoveItemAsync(string userId, string productId);
    Task ClearBasketAsync(string userId);
}

public class RedisBasketService : IBasketService
{
    private static readonly TimeSpan BasketTtl = TimeSpan.FromDays(30);
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly IDatabase _database;

    public RedisBasketService(IConnectionMultiplexer redis)
    {
        _database = redis.GetDatabase();
    }

    public async Task<CustomerBasket> GetBasketAsync(string userId)
    {
        var data = await _database.StringGetAsync(GetKey(userId));
        if (data.IsNullOrEmpty)
        {
            return new CustomerBasket { UserId = userId };
        }

        var basket = JsonSerializer.Deserialize<CustomerBasket>(data.ToString(), JsonOptions);
        return basket ?? new CustomerBasket { UserId = userId };
    }

    public async Task<CustomerBasket> AddItemAsync(string userId, AddBasketItemRequest request)
    {
        var basket = await GetBasketAsync(userId);
        var normalizedId = request.ProductId.Trim();
        var existing = basket.Items.FirstOrDefault(i => i.ProductId == normalizedId);

        if (existing is not null)
        {
            existing.Quantity = Math.Min(99, existing.Quantity + request.Quantity);
            existing.ProductName = request.ProductName.Trim();
            existing.Brand = request.Brand?.Trim();
            existing.Category = request.Category?.Trim();
            existing.ImageUrl = request.ImageUrl?.Trim();
            existing.UnitPrice = request.UnitPrice;
        }
        else
        {
            basket.Items.Add(new BasketItem
            {
                ProductId = normalizedId,
                ProductName = request.ProductName.Trim(),
                Brand = request.Brand?.Trim(),
                Category = request.Category?.Trim(),
                ImageUrl = request.ImageUrl?.Trim(),
                UnitPrice = request.UnitPrice,
                Quantity = Math.Clamp(request.Quantity, 1, 99)
            });
        }

        return await SaveBasketAsync(basket);
    }

    public async Task<CustomerBasket> UpdateItemQuantityAsync(string userId, UpdateBasketItemQuantityRequest request)
    {
        var basket = await GetBasketAsync(userId);
        var normalizedId = request.ProductId.Trim();
        var existing = basket.Items.FirstOrDefault(i => i.ProductId == normalizedId);

        if (existing is null)
        {
            return basket;
        }

        if (request.Quantity <= 0)
        {
            basket.Items.Remove(existing);
        }
        else
        {
            existing.Quantity = Math.Clamp(request.Quantity, 1, 99);
        }

        return await SaveBasketAsync(basket);
    }

    public async Task<CustomerBasket> RemoveItemAsync(string userId, string productId)
    {
        var basket = await GetBasketAsync(userId);
        var decodedId = Uri.UnescapeDataString(productId).Trim();
        var removed = basket.Items.RemoveAll(i => i.ProductId == decodedId);

        if (removed == 0)
        {
            return basket;
        }

        return await SaveBasketAsync(basket);
    }

    public async Task ClearBasketAsync(string userId)
    {
        await _database.KeyDeleteAsync(GetKey(userId));
    }

    private async Task<CustomerBasket> SaveBasketAsync(CustomerBasket basket)
    {
        basket.UpdatedAt = DateTime.UtcNow;

        if (basket.Items.Count == 0)
        {
            await _database.KeyDeleteAsync(GetKey(basket.UserId));
            return basket;
        }

        var json = JsonSerializer.Serialize(basket, JsonOptions);
        await _database.StringSetAsync(GetKey(basket.UserId), json, BasketTtl);
        return basket;
    }

    private static string GetKey(string userId) => $"basket:{userId}";
}
