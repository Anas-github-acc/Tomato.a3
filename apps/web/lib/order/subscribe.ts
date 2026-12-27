import type { LngLat, OrderSnapshot, OrderStatus } from "@/lib/types/order";
import { routeViaStreets } from "@/lib/route";
import { makeInitialSnapshot, subscribeDemoOrder } from "@/lib/demo/order-stream";

// Backend ships uppercase enum values (PLACED, ACCEPTED, READY, PICKED_UP, DELIVERED, CANCELLED);
// the client UI uses finer-grained lowercase statuses. Map once, here.
function normalizeStatus(raw: unknown): OrderStatus | null {
  if (typeof raw !== "string") return null;
  switch (raw.toUpperCase()) {
    case "PLACED": return "placed";
    case "ACCEPTED": return "dispatched";
    case "READY": return "dispatched";
    case "PICKED_UP": return "picked_up";
    case "DELIVERED": return "delivered";
    case "CANCELLED": return "cancelled";
    default:
      // Already a valid frontend status?
      const lower = raw.toLowerCase();
      if (["placed", "paid", "dispatched", "picked_up", "on_the_way", "arriving", "delivered", "cancelled"].includes(lower)) {
        return lower as OrderStatus;
      }
      return null;
  }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

/** Subscribe to live order updates. Uses the real SSE endpoint when
 *  NEXT_PUBLIC_API_URL is set and the id isn't the demo one; otherwise
 *  falls back to the synthetic demo stream. If the real connection
 *  errors out before any event lands, it transparently falls back. */
export function subscribeOrder(
  id: string,
  onSnapshot: (s: OrderSnapshot) => void,
): () => void {
  const isDemo = !API_URL || id === "demo" || id.toLowerCase() === "demo";
  if (isDemo) return subscribeDemoOrder(id, onSnapshot);

  let cancelled = false;
  let fellBack = false;
  let gotFirst = false;
  let cleanupDemo: (() => void) | null = null;
  let snapshot: OrderSnapshot = makeInitialSnapshot(id);

  const fallback = () => {
    if (cancelled || fellBack) return;
    fellBack = true;
    cleanupDemo = subscribeDemoOrder(id, onSnapshot);
  };

  const url = `${API_URL}/api/orders/${encodeURIComponent(id)}/track`;
  let es: EventSource | null;
  try {
    es = new EventSource(url, { withCredentials: false });
  } catch {
    fallback();
    return () => cleanupDemo?.();
  }

  const push = () => onSnapshot({ ...snapshot });

  if (snapshot.route.length <= 2) {
    void routeViaStreets(snapshot.route).then((route) => {
      snapshot = { ...snapshot, route };
      if (gotFirst && !cancelled) push();
    });
  }

  es.addEventListener("snapshot", (ev) => {
    gotFirst = true;
    try {
      const data = JSON.parse((ev as MessageEvent).data);
      snapshot = mergeSnapshot(snapshot, data);
      push();
    } catch {
      // ignore malformed
    }
  });

  es.addEventListener("status", (ev) => {
    gotFirst = true;
    try {
      const data = JSON.parse((ev as MessageEvent).data);
      const s = normalizeStatus(data.status);
      if (s) {
        snapshot = { ...snapshot, status: s };
        push();
      }
    } catch {
      // ignore
    }
  });

  es.addEventListener("location", (ev) => {
    gotFirst = true;
    try {
      const data = JSON.parse((ev as MessageEvent).data);
      if (typeof data.lat === "number" && typeof data.lng === "number") {
        snapshot = { ...snapshot, riderCoord: [data.lng, data.lat] as LngLat };
        push();
      }
    } catch {
      // ignore
    }
  });

  es.addEventListener("eta", (ev) => {
    gotFirst = true;
    try {
      const data = JSON.parse((ev as MessageEvent).data);
      if (typeof data.eta_seconds === "number") {
        snapshot = { ...snapshot, etaSeconds: data.eta_seconds };
        push();
      }
    } catch {
      // ignore
    }
  });

  es.onerror = () => {
    if (!gotFirst) {
      es?.close();
      fallback();
    }
  };

  // Soft timeout: if nothing arrived in 3s, fall back to the demo stream.
  const graceId = window.setTimeout(() => {
    if (!gotFirst) {
      es?.close();
      fallback();
    }
  }, 3000);

  return () => {
    cancelled = true;
    window.clearTimeout(graceId);
    es?.close();
    cleanupDemo?.();
  };
}

// Loosely merge a server snapshot (OpenAPI Order shape) into our client model.
// Unknown fields are ignored; known ones are mapped.
function mergeSnapshot(
  base: OrderSnapshot,
  data: Record<string, unknown>,
): OrderSnapshot {
  const order = (data.order ?? data) as Record<string, unknown>;
  const rider = data.rider as Record<string, unknown> | undefined;

  let next: OrderSnapshot = { ...base };

  if (typeof order.id === "string") next = { ...next, id: order.id };
  const s = normalizeStatus(order.status);
  if (s) {
    next = { ...next, status: s };
  }
  if (typeof order.eta_seconds === "number") {
    next = { ...next, etaSeconds: order.eta_seconds };
  }
  if (typeof order.placed_at === "string") {
    next = { ...next, placedAt: order.placed_at };
  }

  if (rider && rider.location) {
    const loc = rider.location as { lat?: number; lng?: number };
    if (typeof loc.lat === "number" && typeof loc.lng === "number") {
      next = { ...next, riderCoord: [loc.lng, loc.lat] as LngLat };
    }
  }

  return next;
}
