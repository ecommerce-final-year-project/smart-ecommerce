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
        for (var attempt = 1; attempt <= 2; attempt++)
        {
            try
            {
                using var request = new HttpRequestMessage(HttpMethod.Delete, "/api/basket");
                request.Headers.Authorization = AuthenticationHeaderValue.Parse(bearerToken);

                using var response = await _httpClient.SendAsync(request, ct);
                if (response.IsSuccessStatusCode)
                {
                    return;
                }

                _logger.LogWarning(
                    "Sipariş sonrası sepet temizlenemedi (Deneme {Attempt}/2). Durum kodu: {StatusCode}",
                    attempt,
                    response.StatusCode);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(
                    ex,
                    "Sipariş sonrası BasketService ile iletişim kurulamadı (Deneme {Attempt}/2).",
                    attempt);
            }

            if (attempt < 2)
            {
                await Task.Delay(250, ct);
            }
        }
    }
}
