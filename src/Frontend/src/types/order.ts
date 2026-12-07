export type OrderStatus = "Confirmed" | "Preparing" | "Shipped" | "Delivered" | "Cancelled";

export interface CreateOrderRequest {
  shippingAddress: string;
  city: string;
  phone: string;
  note?: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  brand: string | null;
  category: string | null;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus | string;
  totalAmount: number;
  shippingAddress: string;
  city: string;
  phone: string;
  note: string | null;
  createdAt: string;
  items: OrderItem[];
}
