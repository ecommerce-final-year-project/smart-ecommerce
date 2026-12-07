import { apiFetch } from "./client";
import type { CreateOrderRequest, Order } from "../types/order";

export const orderApi = {
  createOrder(payload: CreateOrderRequest, idempotencyKey?: string): Promise<Order> {
    const headers: Record<string, string> = {};
    if (idempotencyKey) {
      headers["Idempotency-Key"] = idempotencyKey;
    }

    return apiFetch<Order>("/api/orders", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
  },

  getMyOrders(signal?: AbortSignal): Promise<Order[]> {
    return apiFetch<Order[]>("/api/orders", { signal });
  },

  getOrderById(id: string, signal?: AbortSignal): Promise<Order> {
    return apiFetch<Order>(`/api/orders/${encodeURIComponent(id)}`, { signal });
  },

  cancelOrder(id: string): Promise<Order> {
    return apiFetch<Order>(`/api/orders/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
    });
  },
};
