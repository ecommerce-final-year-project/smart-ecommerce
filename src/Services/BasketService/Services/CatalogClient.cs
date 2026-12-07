using System.Net;
using System.Text.Json;

namespace BasketService.Services;

public record CatalogProductDto(
    string Id,
    string? Name,
    string? Brand,
    string? Category,
    double? LowestPrice,
    string? ImageUrl
);

public interface ICatalogClient
{
    Task<CatalogProductDto?> GetProductByIdAsync(string productId, CancellationToken ct = default);
}

public class CatalogClient : ICatalogClient
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _httpClient;

    public CatalogClient(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public async Task<CatalogProductDto?> GetProductByIdAsync(string productId, CancellationToken ct = default)
    {
        var normalized = productId.Trim().TrimStart('/');
        using var response = await _httpClient.GetAsync($"/api/products/{normalized}", ct);

        if (response.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }

        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadAsStringAsync(ct);
        return JsonSerializer.Deserialize<CatalogProductDto>(json, JsonOptions);
    }
}
