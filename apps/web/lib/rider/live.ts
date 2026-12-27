import { authFetch, ApiError } from "@/lib/api/fetch";

export interface PendingOffer {
  offer_id: string;
  order_id: string;
}

export interface OffersResponse {
  offers: PendingOffer[];
}

export interface OrderDetail {
  id: string;
  restaurant_id: string;
  status: string;
  pickup_lat: number;
  pickup_lng: number;
  drop_lat: number;
  drop_lng: number;
  items: Array<{ name?: string; qty?: number; price?: number } & Record<string, unknown>>;
  total: number;
  [k: string]: unknown;
}

export interface LocationPing {
  lat: number;
  lng: number;
  heading?: number;
  speed_mps?: number;
  accuracy_m?: number;
}

export async function sendLocation(riderId: string, ping: LocationPing): Promise<void> {
  await authFetch<void>(`/api/riders/${riderId}/location`, { method: "POST", json: ping });
}

export async function fetchOffers(riderId: string): Promise<PendingOffer[]> {
  const res = await authFetch<OffersResponse>(`/api/riders/${riderId}/offers`, { method: "GET" });
  return res.offers;
}

export async function acceptOffer(riderId: string, offerId: string): Promise<{ order_id: string }> {
  return authFetch(`/api/riders/${riderId}/offers/${offerId}/accept`, { method: "POST" });
}

export async function fetchOrder(orderId: string): Promise<OrderDetail> {
  return authFetch<OrderDetail>(`/api/orders/${orderId}`, { method: "GET" });
}

export async function updateOrderStatus(
  orderId: string,
  status: "PICKED_UP" | "DELIVERED" | "CANCELLED",
  reason?: string,
): Promise<void> {
  await authFetch<void>(`/api/orders/${orderId}/status`, {
    method: "POST",
    json: reason ? { status, reason } : { status },
  });
}

export { ApiError };
