import type { LngLat } from "@/lib/types/order";

export type RiderMode = "offline" | "online" | "on_delivery";

export interface DispatchOffer {
  id: string;
  orderId: string;
  restaurant: {
    name: string;
    address: string;
    coord: LngLat;
  };
  dropoff: {
    address: string;
    coord: LngLat;
  };
  pickupDistanceM: number;
  totalDistanceM: number;
  payoutCents: number;
  bonusCents: number;
  itemCount: number;
  expiresAtMs: number;
}

export interface ActiveDelivery {
  orderId: string;
  phase: "to_restaurant" | "at_restaurant" | "to_customer" | "arriving";
  restaurant: { name: string; address: string; coord: LngLat };
  customer: { address: string; coord: LngLat };
  payoutCents: number;
  nextStopEtaSeconds: number;
  riderCoord: LngLat;
  route: LngLat[];
}

export interface RiderStats {
  shiftEarningsCents: number;
  shiftDeliveries: number;
  shiftSeconds: number;
  acceptanceRate: number;
}
