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
  dispatched: "Rider assigned",
  picked_up: "Picked up",
  on_the_way: "On the way",
  arriving: "Arriving",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const STATUS_HINTS: Record<OrderStatus, string> = {
  placed: "We've got your order",
  paid: "Payment confirmed",
  dispatched: "A nearby rider is heading to the kitchen",
  picked_up: "Your rider has your food",
  on_the_way: "Follow your rider live on the map",
  arriving: "Almost at your door",
  delivered: "Enjoy your meal",
  cancelled: "This order was cancelled",
};
