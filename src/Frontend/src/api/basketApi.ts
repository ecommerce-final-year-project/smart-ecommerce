import { apiFetch } from "./client";
import type {
  AddBasketItemRequest,
  CustomerBasket,
  UpdateBasketItemQuantityRequest,
} from "../types/basket";

export const basketApi = {
  getBasket(signal?: AbortSignal): Promise<CustomerBasket> {
    return apiFetch<CustomerBasket>("/api/basket", { signal });
  },

  addItem(payload: AddBasketItemRequest): Promise<CustomerBasket> {
    return apiFetch<CustomerBasket>("/api/basket/items", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateItemQuantity(payload: UpdateBasketItemQuantityRequest): Promise<CustomerBasket> {
    return apiFetch<CustomerBasket>("/api/basket/items", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  removeItem(productId: string): Promise<CustomerBasket> {
    return apiFetch<CustomerBasket>(
      `/api/basket/items?productId=${encodeURIComponent(productId)}`,
      { method: "DELETE" }
    );
  },

  clearBasket(): Promise<CustomerBasket> {
    return apiFetch<CustomerBasket>("/api/basket", { method: "DELETE" });
  },
};
