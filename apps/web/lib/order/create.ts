import { authFetch } from "@/lib/api/fetch";

export interface OrderItem {
  name: string;
  qty: number;
  price: number;
}

export interface CreateOrderInput {
  restaurant_id: string;
  items: OrderItem[];
  pickup_lat: number;
  pickup_lng: number;
  drop_lat: number;
  drop_lng: number;
  total: number;
}

export interface OrderResponse {
  id: string;
  status: string;
  total: number;
  [k: string]: unknown;
}

export async function createOrder(input: CreateOrderInput): Promise<OrderResponse> {
  return authFetch<OrderResponse>("/api/orders", {
    method: "POST",
    json: input,
    idempotencyKey: crypto.randomUUID(),
  });
}
