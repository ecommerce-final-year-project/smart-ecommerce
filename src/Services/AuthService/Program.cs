using AuthService.Data;
using AuthService.Services;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;
using SharedKernel.Authentication;

var builder = WebApplication.CreateBuilder(args);

// 1. Veritabanı (PostgreSQL)
var connectionString = builder.Configuration.GetConnectionString("PostgreSQL");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException("PostgreSQL bağlantı dizesi 'ConnectionStrings:PostgreSQL' bulunamadı.");
}

builder.Services.AddDbContext<AuthDbContext>(options =>
    options.UseNpgsql(connectionString));

// 2. Bağımlılık Enjeksiyonu (DI)
builder.Services.AddScoped<ITokenService, TokenService>();

// 3. JWT Kimlik Doğrulama (SharedKernel)
builder.Services.AddSmartEcommerceJwtAuth(builder.Configuration);

// 4. Controller & OpenAPI
builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

// Veritabanı migration'larını uygula (eski EnsureCreated veritabanlarıyla geriye dönük uyumlu)
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AuthDbContext>();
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
        app.Logger.LogWarning(ex, "Veritabanı bağlantısı/migration sağlanamadı. Docker PostgreSQL servisinin çalıştığından emin olun.");
    }
}

// HTTP Pipeline
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(); // Tarayıcıdan http://localhost:5001/scalar/v1 adresinden test arayüzü sunar
}

app.MapGet("/health", () => Results.Ok(new { service = "AuthService", status = "UP" }));

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

static async Task BaselineLegacySchemaIfNeededAsync(AuthDbContext db)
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

        var hasUsersTable = await TableExistsAsync(connection, "Users");
        var hasHistoryTable = await TableExistsAsync(connection, "__EFMigrationsHistory");

        if (hasUsersTable && !hasHistoryTable)
        {
            await using var createHistory = connection.CreateCommand();
            createHistory.CommandText = """
                CREATE TABLE IF NOT EXISTS "__EFMigrationsHistory" (
                    "MigrationId" character varying(150) NOT NULL,
                    "ProductVersion" character varying(32) NOT NULL,
                    CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY ("MigrationId")
                );
                INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
                VALUES (@migrationId, '10.0.14')
                ON CONFLICT DO NOTHING;
                """;
            var migrationParam = createHistory.CreateParameter();
            migrationParam.ParameterName = "@migrationId";
            migrationParam.Value = initialMigration;
            createHistory.Parameters.Add(migrationParam);
            await createHistory.ExecuteNonQueryAsync();
        }
    }
    finally
    {
        await connection.CloseAsync();
    }
}
