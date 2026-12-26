export type OrderStatus =
  | "placed"
  | "paid"
  | "dispatched"
  | "picked_up"
  | "on_the_way"
  | "arriving"
  | "delivered"
  | "cancelled";

export type LngLat = [number, number];

export interface OrderSnapshot {
  id: string;
  status: OrderStatus;
  placedAt: string;
  etaSeconds: number;
  rider: {
    id: string;
    name: string;
    rating: number;
    mode: "bike" | "scooter" | "car";
  };
  restaurant: {
    name: string;
    coord: LngLat;
  };
  customer: {
    address: string;
    coord: LngLat;
  };
  riderCoord: LngLat;
  route: LngLat[];
  routeProgress: number; // 0..1
  items: { name: string; qty: number; price: number }[];
  subtotalCents: number;
  feeCents: number;
  totalCents: number;
  events: OrderEvent[];
}

export interface OrderEvent {
  type: "status" | "location" | "eta";
  at: string;
  status?: OrderStatus;
  coord?: LngLat;
  etaSeconds?: number;
  note?: string;
}

export const STATUS_ORDER: OrderStatus[] = [
  "placed",
  "paid",
  "dispatched",
  "picked_up",
  "on_the_way",
  "arriving",
  "delivered",
];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  placed: "Placed",
  paid: "Paid",
  dispatched: "Dispatched",
  picked_up: "Picked up",
  on_the_way: "On the way",
  arriving: "Arriving",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const STATUS_HINTS: Record<OrderStatus, string> = {
  placed: "Idempotency-Key accepted",
  paid: "Signed webhook validated",
  dispatched: "H3 ring 2 · nearest rider",
  picked_up: "Rider has the bag",
  on_the_way: "GPS streaming via SSE",
  arriving: "Rider within 1 block",
  delivered: "Offer closed · streams acked",
  cancelled: "Order was cancelled",
};
