using Microsoft.EntityFrameworkCore;
using OrderService.Data;
using OrderService.Services;
using Scalar.AspNetCore;
using SharedKernel.Authentication;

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

// 3. JWT Kimlik Doğrulama (SharedKernel)
builder.Services.AddSmartEcommerceJwtAuth(builder.Configuration);

// 4. Controller & OpenAPI
builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

// Veritabanı migration'larını uygula (eski EnsureCreated veritabanlarıyla geriye dönük uyumlu)
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<OrderDbContext>();
    try
    {
        if (await db.Database.CanConnectAsync())
        {
            await BaselineLegacySchemaIfNeededAsync(db);
        }
        await db.Database.MigrateAsync();
    }
    catch (Exception ex)
    {
        app.Logger.LogWarning(ex, "PostgreSQL bağlantısı/migration sağlanamadı. Docker PostgreSQL servisinin çalıştığından emin olun.");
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

static async Task BaselineLegacySchemaIfNeededAsync(OrderDbContext db)
{
    var initialMigration = db.Database.GetMigrations().FirstOrDefault();
    if (string.IsNullOrEmpty(initialMigration))
    {
        return;
    }

    var connection = db.Database.GetDbConnection();
    await connection.OpenAsync();
    try
    {
        static async Task<bool> TableExistsAsync(System.Data.Common.DbConnection conn, string tableName)
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText =
                "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = @name);";
            var param = cmd.CreateParameter();
            param.ParameterName = "@name";
            param.Value = tableName;
            cmd.Parameters.Add(param);
            var result = await cmd.ExecuteScalarAsync();
            return result is true;
        }

        var hasOrdersTable = await TableExistsAsync(connection, "Orders");
        var hasHistoryTable = await TableExistsAsync(connection, "__EFMigrationsHistory");

        if (hasOrdersTable && !hasHistoryTable)
        {
            await using var baselineCmd = connection.CreateCommand();
            baselineCmd.CommandText = """
                ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "IdempotencyKey" character varying(64);
                CREATE UNIQUE INDEX IF NOT EXISTS "IX_Orders_UserId_IdempotencyKey" ON "Orders" ("UserId", "IdempotencyKey");
                CREATE TABLE IF NOT EXISTS "__EFMigrationsHistory" (
                    "MigrationId" character varying(150) NOT NULL,
                    "ProductVersion" character varying(32) NOT NULL,
                    CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY ("MigrationId")
                );
                INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
                VALUES (@migrationId, '10.0.14')
                ON CONFLICT DO NOTHING;
                """;
            var migrationParam = baselineCmd.CreateParameter();
            migrationParam.ParameterName = "@migrationId";
            migrationParam.Value = initialMigration;
            baselineCmd.Parameters.Add(migrationParam);
            await baselineCmd.ExecuteNonQueryAsync();
        }
    }
    finally
    {
        await connection.CloseAsync();
    }
}
