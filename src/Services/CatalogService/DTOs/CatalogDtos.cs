namespace CatalogService.DTOs;

public record ProductListItemDto(
    string Id,
    string? Name,
    string? Brand,
    string? Category,
    double? LowestPrice,
    double? EpeyScore,
    double? UserScore,
    string? ImageUrl
);

public record ProductDetailDto(
    string Id,
    string? Source,
    string? Name,
    string? Brand,
    string? Category,
    double? LowestPrice,
    double? EpeyScore,
    double? UserScore,
    string? ImageUrl,
    string? Url,
    DateTime? LoadedAt,
    Dictionary<string, string> Specs
);

public record CategoryCountDto(
    string Category,
    long ProductCount
);

public record PagedResult<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PageSize,
    long TotalCount,
    int TotalPages
);

public class ProductQueryParameters
{
    public string? Search { get; set; }
    public string? Category { get; set; }
    public string? Brand { get; set; }
    public double? MinPrice { get; set; }
    public double? MaxPrice { get; set; }
    public string? Sort { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
