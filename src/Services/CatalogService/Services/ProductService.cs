using System.Text.RegularExpressions;
using CatalogService.DTOs;
using CatalogService.Models;
using CatalogService.Options;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;

namespace CatalogService.Services;

public interface IProductService
{
    Task<PagedResult<ProductListItemDto>> GetProductsAsync(ProductQueryParameters query, CancellationToken ct = default);
    Task<ProductDetailDto?> GetProductByIdAsync(string id, CancellationToken ct = default);
    Task<IReadOnlyList<CategoryCountDto>> GetCategoriesAsync(CancellationToken ct = default);
    Task<IReadOnlyList<string>> GetBrandsAsync(string? category = null, CancellationToken ct = default);
    Task EnsureIndexesAsync(CancellationToken ct = default);
}

public class ProductService : IProductService
{
    private readonly IMongoCollection<Product> _products;

    public ProductService(IMongoClient mongoClient, IOptions<MongoDbSettings> settings)
    {
        var dbSettings = settings.Value;
        var database = mongoClient.GetDatabase(dbSettings.DatabaseName);
        _products = database.GetCollection<Product>(dbSettings.ProductsCollectionName);
    }

    public async Task<PagedResult<ProductListItemDto>> GetProductsAsync(
        ProductQueryParameters query,
        CancellationToken ct = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 50);

        var filter = BuildFilter(query);
        var sort = BuildSort(query.Sort);
        var projection = Builders<Product>.Projection.Exclude(p => p.Specs);

        var totalCount = await _products.CountDocumentsAsync(filter, cancellationToken: ct);

        var products = await _products
            .Find(filter)
            .Sort(sort)
            .Skip((page - 1) * pageSize)
            .Limit(pageSize)
            .Project<Product>(projection)
            .ToListAsync(ct);

        var items = products
            .Select(p => new ProductListItemDto(
                p.Id,
                p.Name,
                p.Brand,
                p.Category,
                p.LowestPrice,
                p.EpeyScore,
                p.UserScore,
                p.ImageUrl))
            .ToList();

        var totalPages = totalCount == 0 ? 0 : (int)Math.Ceiling(totalCount / (double)pageSize);

        return new PagedResult<ProductListItemDto>(items, page, pageSize, totalCount, totalPages);
    }

    public async Task<ProductDetailDto?> GetProductByIdAsync(string id, CancellationToken ct = default)
    {
        var decodedId = Uri.UnescapeDataString(id).Trim();
        var product = await _products
            .Find(Builders<Product>.Filter.Eq(p => p.Id, decodedId))
            .FirstOrDefaultAsync(ct);

        if (product is null)
        {
            return null;
        }

        return new ProductDetailDto(
            product.Id,
            product.Source,
            product.Name,
            product.Brand,
            product.Category,
            product.LowestPrice,
            product.EpeyScore,
            product.UserScore,
            product.ImageUrl,
            product.Url,
            product.LoadedAt,
            product.Specs ?? new Dictionary<string, string>());
    }

    public async Task<IReadOnlyList<CategoryCountDto>> GetCategoriesAsync(CancellationToken ct = default)
    {
        var categories = await _products
            .Aggregate()
            .Match(p => p.Category != null && p.Category != "")
            .Group(p => p.Category!, g => new CategoryCountDto(g.Key, g.LongCount()))
            .SortBy(c => c.Category)
            .ToListAsync(ct);

        return categories;
    }

    public async Task<IReadOnlyList<string>> GetBrandsAsync(string? category = null, CancellationToken ct = default)
    {
        var builder = Builders<Product>.Filter;
        var filters = new List<FilterDefinition<Product>>
        {
            builder.Ne(p => p.Brand, null),
            builder.Ne(p => p.Brand, string.Empty)
        };

        if (!string.IsNullOrWhiteSpace(category))
        {
            filters.Add(builder.Eq(p => p.Category, category.Trim()));
        }

        var filter = builder.And(filters);
        using var cursor = await _products.DistinctAsync(p => p.Brand, filter, cancellationToken: ct);
        var rawBrands = await cursor.ToListAsync(ct);

        return rawBrands
            .Where(b => !string.IsNullOrWhiteSpace(b))
            .Select(b => b!)
            .OrderBy(b => b, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    public async Task EnsureIndexesAsync(CancellationToken ct = default)
    {
        var indexKeys = Builders<Product>.IndexKeys;
        var indexes = new List<CreateIndexModel<Product>>
        {
            new(indexKeys.Ascending(p => p.Category)),
            new(indexKeys.Ascending(p => p.Brand)),
            new(indexKeys.Ascending(p => p.LowestPrice)),
            new(indexKeys.Descending(p => p.EpeyScore))
        };

        await _products.Indexes.CreateManyAsync(indexes, ct);
    }

    private static FilterDefinition<Product> BuildFilter(ProductQueryParameters query)
    {
        var builder = Builders<Product>.Filter;
        var filters = new List<FilterDefinition<Product>>();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var escaped = Regex.Escape(query.Search.Trim());
            var regex = new BsonRegularExpression(escaped, "i");
            filters.Add(builder.Or(
                builder.Regex(p => p.Name, regex),
                builder.Regex(p => p.Brand, regex)));
        }

        if (!string.IsNullOrWhiteSpace(query.Category))
        {
            filters.Add(builder.Eq(p => p.Category, query.Category.Trim()));
        }

        if (!string.IsNullOrWhiteSpace(query.Brand))
        {
            filters.Add(builder.Eq(p => p.Brand, query.Brand.Trim()));
        }

        if (query.MinPrice.HasValue)
        {
            filters.Add(builder.Gte(p => p.LowestPrice, query.MinPrice.Value));
        }

        if (query.MaxPrice.HasValue)
        {
            filters.Add(builder.Lte(p => p.LowestPrice, query.MaxPrice.Value));
        }

        return filters.Count == 0 ? builder.Empty : builder.And(filters);
    }

    private static SortDefinition<Product> BuildSort(string? sort)
    {
        var builder = Builders<Product>.Sort;

        return sort?.Trim().ToLowerInvariant() switch
        {
            "price_asc" => builder.Ascending(p => p.LowestPrice),
            "price_desc" => builder.Descending(p => p.LowestPrice),
            "name_asc" => builder.Ascending(p => p.Name),
            _ => builder.Descending(p => p.EpeyScore).Ascending(p => p.Name)
        };
    }
}
