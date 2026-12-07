using BasketService.Services;
using Scalar.AspNetCore;
using SharedKernel.Authentication;
using StackExchange.Redis;

var builder = WebApplication.CreateBuilder(args);

// 1. Redis Bağlantısı
var redisConnectionString = builder.Configuration.GetConnectionString("Redis");
if (string.IsNullOrWhiteSpace(redisConnectionString))
{
    throw new InvalidOperationException("Redis bağlantı dizesi 'ConnectionStrings:Redis' bulunamadı.");
}

var redisOptions = ConfigurationOptions.Parse(redisConnectionString);
redisOptions.AbortOnConnectFail = false;

builder.Services.AddSingleton<IConnectionMultiplexer>(_ => ConnectionMultiplexer.Connect(redisOptions));
builder.Services.AddScoped<IBasketService, RedisBasketService>();

// 2. Servisler Arası İletişim (CatalogService — fiyat/ürün doğrulama)
var catalogServiceUrl = builder.Configuration["Services:CatalogServiceUrl"] ?? "http://localhost:5002";
builder.Services.AddHttpClient<ICatalogClient, CatalogClient>(client =>
{
    client.BaseAddress = new Uri(catalogServiceUrl);
    client.Timeout = TimeSpan.FromSeconds(10);
});

// 3. JWT Kimlik Doğrulama (SharedKernel)
builder.Services.AddSmartEcommerceJwtAuth(builder.Configuration);

// 4. Controller & OpenAPI
builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(); // Tarayıcıdan http://localhost:5003/scalar/v1 adresinden test arayüzü sunar
}

app.MapGet("/health", () => Results.Ok(new { service = "BasketService", status = "UP" }));

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
