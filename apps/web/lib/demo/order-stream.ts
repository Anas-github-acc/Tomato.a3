import type {
  LngLat,
  OrderEvent,
  OrderSnapshot,
  OrderStatus,
} from "@/lib/types/order";

// Hand-drawn route through SF Mission, chosen for recognizability.
const ROUTE: LngLat[] = [
  [-122.4192, 37.7606], // restaurant: 16th & Mission
  [-122.4198, 37.7612],
  [-122.4207, 37.7619],
  [-122.4219, 37.7625],
  [-122.4232, 37.7631],
  [-122.4241, 37.7636],
  [-122.4248, 37.7643],
  [-122.4252, 37.7651], // customer: Castro & 18th
];

const ETA_START_SECONDS = 14 * 60;
const CYCLE_SECONDS = 50;

const BASE_SNAPSHOT: Omit<
  OrderSnapshot,
  "status" | "riderCoord" | "routeProgress" | "etaSeconds" | "events"
> = {
  id: "A7F3-21",
  placedAt: new Date(Date.now() - 6 * 60_000).toISOString(),
  rider: { id: "r_87", name: "Marcos", rating: 4.92, mode: "scooter" },
  restaurant: { name: "Taquería Vallarta", coord: ROUTE[0] },
  customer: {
    address: "4127 Castro St · Apt 3",
    coord: ROUTE[ROUTE.length - 1],
  },
  route: ROUTE,
  items: [
    { name: "Carnitas burrito", qty: 1, price: 1399 },
    { name: "Street tacos (3)", qty: 1, price: 999 },
    { name: "Horchata", qty: 2, price: 399 },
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
    etaSeconds: ETA_START_SECONDS,
    riderCoord: ROUTE[0],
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

function interpolate(route: LngLat[], t: number): LngLat {
  if (t <= 0) return route[0];
  if (t >= 1) return route[route.length - 1];
  const segments = route.length - 1;
  const scaled = t * segments;
  const i = Math.floor(scaled);
  const frac = scaled - i;
  const a = route[i];
  const b = route[i + 1];
  return [a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac];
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

  const tick = () => {
    const elapsed = ((performance.now() - start) / 1000) % CYCLE_SECONDS;
    const t = elapsed / CYCLE_SECONDS;
    const status = statusForProgress(t);
    const coord = interpolate(ROUTE, t);
    const etaSeconds = Math.max(0, Math.round((1 - t) * ETA_START_SECONDS));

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
