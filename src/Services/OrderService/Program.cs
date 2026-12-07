using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using OrderService.Data;
using OrderService.Services;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// 1. Veritabanı (PostgreSQL)
var connectionString = builder.Configuration.GetConnectionString("PostgreSQL");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException("PostgreSQL bağlantı dizesi 'ConnectionStrings:PostgreSQL' bulunamadı.");
}

builder.Services.AddDbContext<OrderDbContext>(options =>
    options.UseNpgsql(connectionString));

// 2. Servisler Arası İletişim (BasketService HTTP Client)
var basketServiceUrl = builder.Configuration["Services:BasketServiceUrl"] ?? "http://localhost:5003";
builder.Services.AddHttpClient<IBasketClient, BasketClient>(client =>
{
    client.BaseAddress = new Uri(basketServiceUrl);
    client.Timeout = TimeSpan.FromSeconds(10);
});

// 3. JWT Kimlik Doğrulama (AuthService ile uyumlu)
var jwtSecretKey = builder.Configuration["Jwt:SecretKey"];
if (string.IsNullOrWhiteSpace(jwtSecretKey))
{
    throw new InvalidOperationException("Jwt:SecretKey konfigürasyonu eksik.");
}
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "SmartEcommerce";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "SmartEcommerceClients";

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.MapInboundClaims = false;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidIssuer = jwtIssuer,
        ValidateAudience = true,
        ValidAudience = jwtAudience,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecretKey)),
        ClockSkew = TimeSpan.Zero,
        RoleClaimType = "role",
        NameClaimType = "name"
    };
});

builder.Services.AddAuthorization();

// 4. Controller & OpenAPI
builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

// Veritabanı tablolarını başlangıçta oluştur
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<OrderDbContext>();
    try
    {
        db.Database.EnsureCreated();
    }
    catch (Exception ex)
    {
        app.Logger.LogWarning(ex, "PostgreSQL bağlantısı sağlanamadı. Docker PostgreSQL servisinin çalıştığından emin olun.");
    }
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(); // Tarayıcıdan http://localhost:5004/scalar/v1 adresinden test arayüzü sunar
}

app.MapGet("/health", () => Results.Ok(new { service = "OrderService", status = "UP" }));

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
