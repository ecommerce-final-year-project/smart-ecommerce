using System.ComponentModel.DataAnnotations;

namespace OrderService.DTOs;

public record CreateOrderRequest(
    [Required(ErrorMessage = "Teslimat adresi zorunludur.")]
    [StringLength(300, ErrorMessage = "Teslimat adresi en fazla 300 karakter olabilir.")]
    string ShippingAddress,

    [Required(ErrorMessage = "Şehir alanı zorunludur.")]
    [StringLength(80, ErrorMessage = "Şehir adı en fazla 80 karakter olabilir.")]
    string City,

    [Required(ErrorMessage = "Telefon numarası zorunludur.")]
    [StringLength(30, ErrorMessage = "Telefon numarası en fazla 30 karakter olabilir.")]
    [RegularExpression(@"^\+?[0-9\s\-\(\)]{10,20}$", ErrorMessage = "Geçerli bir telefon numarası giriniz (ör. 0555 123 45 67).")]
    string Phone,

    [StringLength(300, ErrorMessage = "Sipariş notu en fazla 300 karakter olabilir.")]
    string? Note
);

public record OrderItemDto(
    Guid Id,
    string ProductId,
    string ProductName,
    string? Brand,
    string? Category,
    string? ImageUrl,
    decimal UnitPrice,
    int Quantity,
    decimal LineTotal
);

public record OrderDto(
    Guid Id,
    string OrderNumber,
    string Status,
    decimal TotalAmount,
    string ShippingAddress,
    string City,
    string Phone,
    string? Note,
    DateTime CreatedAt,
    IReadOnlyList<OrderItemDto> Items
);

public record BasketClientItemDto(
    string ProductId,
    string ProductName,
    string? Brand,
    string? Category,
    string? ImageUrl,
    decimal UnitPrice,
    int Quantity
);

public record BasketClientResponseDto(
    string UserId,
    List<BasketClientItemDto> Items,
    decimal TotalPrice
);
