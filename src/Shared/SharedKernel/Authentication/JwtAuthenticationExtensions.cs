using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace SharedKernel.Authentication;

public record JwtSettings(
    string SecretKey,
    string Issuer,
    string Audience,
    int ExpirationMinutes
);

public static class JwtAuthenticationExtensions
{
    public const int MinSecretKeyBytes = 32;

    public static JwtSettings ValidateAndGetJwtSettings(IConfiguration configuration)
    {
        var secretKey = configuration["Jwt:SecretKey"];
        if (string.IsNullOrWhiteSpace(secretKey))
        {
            throw new InvalidOperationException("Jwt:SecretKey konfigürasyonu eksik.");
        }

        if (Encoding.UTF8.GetByteCount(secretKey) < MinSecretKeyBytes)
        {
            throw new InvalidOperationException(
                $"Jwt:SecretKey en az {MinSecretKeyBytes} byte uzunluğunda olmalıdır.");
        }

        var issuer = configuration["Jwt:Issuer"] ?? "SmartEcommerce";
        var audience = configuration["Jwt:Audience"] ?? "SmartEcommerceClients";
        var expirationMinutes = int.TryParse(configuration["Jwt:ExpirationMinutes"], out var exp) && exp > 0
            ? exp
            : 120;

        return new JwtSettings(secretKey, issuer, audience, expirationMinutes);
    }

    public static IServiceCollection AddSmartEcommerceJwtAuth(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var jwt = ValidateAndGetJwtSettings(configuration);

        services
            .AddAuthentication(options =>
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
                    ValidIssuer = jwt.Issuer,
                    ValidateAudience = true,
                    ValidAudience = jwt.Audience,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.SecretKey)),
                    ClockSkew = TimeSpan.Zero,
                    RoleClaimType = "role",
                    NameClaimType = "name"
                };
            });

        services.AddAuthorization();

        return services;
    }
}
