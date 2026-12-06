using CatalogService.Options;
using CatalogService.Services;
using MongoDB.Driver;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// 1. Veritabanı (MongoDB)
var mongoConnectionString = builder.Configuration.GetConnectionString("MongoDB");
if (string.IsNullOrWhiteSpace(mongoConnectionString))
{
    throw new InvalidOperationException("MongoDB bağlantı dizesi 'ConnectionStrings:MongoDB' bulunamadı.");
}

builder.Services.Configure<MongoDbSettings>(
    builder.Configuration.GetSection(MongoDbSettings.SectionName));

builder.Services.AddSingleton<IMongoClient>(_ => new MongoClient(mongoConnectionString));
builder.Services.AddScoped<IProductService, ProductService>();

// 2. Controller & OpenAPI
builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

// MongoDB indekslerini başlangıçta doğrula
using (var scope = app.Services.CreateScope())
{
    var productService = scope.ServiceProvider.GetRequiredService<IProductService>();
    try
    {
        await productService.EnsureIndexesAsync();
    }
    catch (Exception ex)
    {
        app.Logger.LogWarning(ex, "MongoDB bağlantısı sağlanamadı. Docker MongoDB servisinin çalıştığından emin olun.");
    }
}

// HTTP Pipeline
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(); // Tarayıcıdan http://localhost:5002/scalar/v1 adresinden test arayüzü sunar
}

app.MapGet("/health", () => Results.Ok(new { service = "CatalogService", status = "UP" }));

app.MapControllers();

app.Run();
