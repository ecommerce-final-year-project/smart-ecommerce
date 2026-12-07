export interface BasketItem {
  productId: string;
  productName: string;
  brand: string | null;
  category: string | null;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
}

export interface CustomerBasket {
  userId: string;
  items: BasketItem[];
  updatedAt: string;
  totalItems: number;
  totalPrice: number;
}

export interface AddBasketItemRequest {
  productId: string;
  productName: string;
  brand?: string | null;
  category?: string | null;
  imageUrl?: string | null;
  unitPrice: number;
  quantity?: number;
}

export interface UpdateBasketItemQuantityRequest {
  productId: string;
  quantity: number;
}
