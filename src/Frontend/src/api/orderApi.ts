import { apiFetch } from "./client";
import type { CreateOrderRequest, Order } from "../types/order";

export const orderApi = {
  createOrder(payload: CreateOrderRequest): Promise<Order> {
    return apiFetch<Order>("/api/orders", {
      method: "POST",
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
