using System.Net.Http.Headers;
using System.Text.Json;
using OrderService.DTOs;

namespace OrderService.Services;

public interface IBasketClient
{
    Task<BasketClientResponseDto?> GetBasketAsync(string bearerToken, CancellationToken ct = default);
    Task ClearBasketAsync(string bearerToken, CancellationToken ct = default);
}

public class BasketClient : IBasketClient
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _httpClient;
    private readonly ILogger<BasketClient> _logger;

    public BasketClient(HttpClient httpClient, ILogger<BasketClient> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
    }

    public async Task<BasketClientResponseDto?> GetBasketAsync(string bearerToken, CancellationToken ct = default)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/basket");
        request.Headers.Authorization = AuthenticationHeaderValue.Parse(bearerToken);

        using var response = await _httpClient.SendAsync(request, ct);
        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadAsStringAsync(ct);
        return JsonSerializer.Deserialize<BasketClientResponseDto>(json, JsonOptions);
    }

    public async Task ClearBasketAsync(string bearerToken, CancellationToken ct = default)
    {
        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Delete, "/api/basket");
            request.Headers.Authorization = AuthenticationHeaderValue.Parse(bearerToken);

            using var response = await _httpClient.SendAsync(request, ct);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Sipariş sonrası sepet temizlenemedi. Durum kodu: {StatusCode}", response.StatusCode);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Sipariş sonrası BasketService ile iletişim kurulamadı.");
        }
    }
}
