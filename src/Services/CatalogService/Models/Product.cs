using MongoDB.Bson.Serialization.Attributes;

namespace CatalogService.Models;

[BsonIgnoreExtraElements]
public class Product
{
    [BsonId]
    [BsonElement("_id")]
    public string Id { get; set; } = string.Empty;

    [BsonElement("source")]
    public string? Source { get; set; }

    [BsonElement("kategori")]
    public string? Category { get; set; }

    [BsonElement("ad")]
    public string? Name { get; set; }

    [BsonElement("marka")]
    public string? Brand { get; set; }

    [BsonElement("url")]
    public string? Url { get; set; }

    [BsonElement("gorsel")]
    public string? ImageUrl { get; set; }

    [BsonElement("en_dusuk_fiyat_tl")]
    public double? LowestPrice { get; set; }

    [BsonElement("epey_puani")]
    public double? EpeyScore { get; set; }

    [BsonElement("kullanici_puani")]
    public double? UserScore { get; set; }

    [BsonElement("loaded_at")]
    public DateTime? LoadedAt { get; set; }

    [BsonElement("specs")]
    public Dictionary<string, string>? Specs { get; set; }
}
