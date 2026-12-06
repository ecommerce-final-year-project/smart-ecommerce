namespace CatalogService.Options;

public class MongoDbSettings
{
    public const string SectionName = "MongoDb";

    public string DatabaseName { get; set; } = "catalog_db";
    public string ProductsCollectionName { get; set; } = "products";
}
