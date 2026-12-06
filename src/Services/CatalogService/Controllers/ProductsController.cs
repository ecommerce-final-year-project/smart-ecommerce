using CatalogService.DTOs;
using CatalogService.Services;
using Microsoft.AspNetCore.Mvc;

namespace CatalogService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;

    public ProductsController(IProductService productService)
    {
        _productService = productService;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<ProductListItemDto>>> GetProducts(
        [FromQuery] ProductQueryParameters query,
        CancellationToken ct)
    {
        var result = await _productService.GetProductsAsync(query, ct);
        return Ok(result);
    }

    [HttpGet("categories")]
    public async Task<ActionResult<IReadOnlyList<CategoryCountDto>>> GetCategories(CancellationToken ct)
    {
        var categories = await _productService.GetCategoriesAsync(ct);
        return Ok(categories);
    }

    [HttpGet("brands")]
    public async Task<ActionResult<IReadOnlyList<string>>> GetBrands(
        [FromQuery] string? category,
        CancellationToken ct)
    {
        var brands = await _productService.GetBrandsAsync(category, ct);
        return Ok(brands);
    }

    // MongoDB _id değerleri '/' içerdiği için (ör. epey:akilli-telefonlar/...) catch-all route kullanıyoruz.
    [HttpGet("{*id}")]
    public async Task<ActionResult<ProductDetailDto>> GetProductById(string id, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(id))
        {
            return BadRequest(new { message = "Ürün kimliği boş olamaz." });
        }

        var product = await _productService.GetProductByIdAsync(id, ct);
        if (product is null)
        {
            return NotFound(new { message = "Ürün bulunamadı." });
        }

        return Ok(product);
    }
}
