using System.Security.Claims;

namespace SharedKernel.Authentication;

public static class ClaimsPrincipalExtensions
{
    public static string? GetUserIdString(this ClaimsPrincipal user)
    {
        var raw = user.FindFirstValue("sub") ?? user.FindFirstValue(ClaimTypes.NameIdentifier);
        return string.IsNullOrWhiteSpace(raw) ? null : raw.Trim();
    }

    public static Guid? GetUserGuid(this ClaimsPrincipal user)
    {
        var raw = user.GetUserIdString();
        return Guid.TryParse(raw, out var id) ? id : null;
    }

    public static string GetUserFullName(this ClaimsPrincipal user)
    {
        return user.FindFirstValue("name")
            ?? user.FindFirstValue(ClaimTypes.Name)
            ?? string.Empty;
    }

    public static string GetUserEmail(this ClaimsPrincipal user)
    {
        return user.FindFirstValue("email")
            ?? user.FindFirstValue(ClaimTypes.Email)
            ?? string.Empty;
    }
}
