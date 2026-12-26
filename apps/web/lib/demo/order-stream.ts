import type {
  LngLat,
  OrderEvent,
  OrderSnapshot,
  OrderStatus,
} from "@/lib/types/order";
import { lineLength, pointAtDistance, routeViaStreets } from "@/lib/route";

const RESTAURANT: LngLat = [-122.4267, 37.7762]; // Hayes Valley
const CUSTOMER: LngLat = [-122.4175, 37.8018]; // 1234 Lombard St
// Straight placeholder until the street route resolves.
const STRAIGHT: LngLat[] = [RESTAURANT, CUSTOMER];
const SCOOTER_METERS_PER_SECOND = 5;

const CYCLE_SECONDS = 50;

const BASE_SNAPSHOT: Omit<
  OrderSnapshot,
  "status" | "riderCoord" | "routeProgress" | "etaSeconds" | "events"
> = {
  id: "A7F3-21",
  placedAt: new Date(Date.now() - 6 * 60_000).toISOString(),
  rider: { id: "r_87", name: "Marcos", rating: 4.92, mode: "scooter" },
  restaurant: { name: "Souvla", coord: RESTAURANT },
  customer: {
    address: "1234 Lombard St · Apt 3",
    coord: CUSTOMER,
  },
  route: STRAIGHT,
  items: [
    { name: "Chicken pita", qty: 1, price: 1399 },
    { name: "Greek fries", qty: 1, price: 999 },
    { name: "Frozen Greek yogurt", qty: 2, price: 399 },
  ],
  subtotalCents: 3196,
  feeCents: 299,
  totalCents: 3495,
};

export function makeInitialSnapshot(id: string): OrderSnapshot {
  return {
    ...BASE_SNAPSHOT,
    id,
    status: "placed",
    etaSeconds: etaFor(lineLength(STRAIGHT)),
    riderCoord: RESTAURANT,
    routeProgress: 0,
    events: [
      {
        type: "status",
        at: BASE_SNAPSHOT.placedAt,
        status: "placed",
        note: "Order received",
      },
    ],
  };
}

function etaFor(meters: number): number {
  return Math.round(meters / SCOOTER_METERS_PER_SECOND);
}

function statusForProgress(t: number): OrderStatus {
  if (t < 0.05) return "placed";
  if (t < 0.1) return "paid";
  if (t < 0.18) return "dispatched";
  if (t < 0.28) return "picked_up";
  if (t < 0.85) return "on_the_way";
  if (t < 0.98) return "arriving";
  return "delivered";
}

/** Subscribe to a synthetic SSE-shaped stream for the demo order.
 *  Returns an unsubscribe. `onEvent` fires on each tick with the latest snapshot.
 */
export function subscribeDemoOrder(
  id: string,
  onSnapshot: (s: OrderSnapshot) => void,
): () => void {
  const start = performance.now();
  const baseEvents: OrderEvent[] = [
    {
      type: "status",
      at: BASE_SNAPSHOT.placedAt,
      status: "placed",
      note: "Order received",
    },
  ];
  let lastStatus: OrderStatus = "placed";
  let route = STRAIGHT;
  let length = lineLength(route);
  void routeViaStreets(STRAIGHT).then((r) => {
    route = r;
    length = lineLength(r);
  });

  const tick = () => {
    const elapsed = ((performance.now() - start) / 1000) % CYCLE_SECONDS;
    const t = elapsed / CYCLE_SECONDS;
    const status = statusForProgress(t);
    const coord = pointAtDistance(route, t * length);
    const etaSeconds = etaFor((1 - t) * length);

    if (status !== lastStatus) {
      baseEvents.push({
        type: "status",
        at: new Date().toISOString(),
        status,
      });
      lastStatus = status;
    }

    onSnapshot({
      ...BASE_SNAPSHOT,
      id,
      status,
      route,
      riderCoord: coord,
      routeProgress: t,
      etaSeconds,
      events: [...baseEvents],
    });
  };

  tick();
  const handle = window.setInterval(tick, 400);
  return () => window.clearInterval(handle);
}
