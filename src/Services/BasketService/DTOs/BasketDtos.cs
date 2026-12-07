using System.ComponentModel.DataAnnotations;

namespace BasketService.DTOs;

public record AddBasketItemRequest(
    [Required(ErrorMessage = "Ürün kimliği zorunludur.")]
    string ProductId,

    [Range(1, 99, ErrorMessage = "Adet 1 ile 99 arasında olmalıdır.")]
    int Quantity = 1
);

public record UpdateBasketItemQuantityRequest(
    [Required(ErrorMessage = "Ürün kimliği zorunludur.")]
    string ProductId,

    [Range(0, 99, ErrorMessage = "Adet 0 ile 99 arasında olmalıdır.")]
    int Quantity
);
