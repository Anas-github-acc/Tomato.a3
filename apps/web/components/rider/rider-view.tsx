"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Power, X } from "lucide-react";
import { RiderMap } from "@/components/rider/rider-map";
import { ActiveDeliveryBar } from "@/components/rider/active-delivery-bar";
import { ShiftPanel } from "@/components/rider/shift-panel";
import { useSession } from "@/lib/auth/hooks";
import {
  acceptOffer,
  ApiError,
  fetchOffers,
  fetchOrder,
  sendLocation,
  updateOrderStatus,
  type LocationPing,
  type OrderDetail,
  type PendingOffer,
} from "@/lib/rider/live";
import type { LngLat } from "@/lib/types/order";
import type { ActiveDelivery, RiderMode, RiderStats } from "@/lib/types/rider";

// Map centre used until the browser reports a position.
const DEFAULT_COORD: LngLat = [77.5946, 12.9716];
const OFFER_VISIBLE_MS = 20_000;
const POLL_MS = 3_000;
const HEARTBEAT_MS = 5_000;
const MIN_PING_GAP_MS = 3_000;

interface Delivery {
  order: OrderDetail;
  phase: "to_restaurant" | "to_customer";
}

export function RiderView() {
  const { user, ready } = useSession();

  if (!ready) {
    return <div className="h-[calc(100dvh-79px)] w-full animate-pulse bg-muted" />;
  }
  if (!user || user.role !== "rider" || !user.profile_id) {
    return (
      <div className="flex h-[calc(100dvh-79px)] w-full flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="font-display text-2xl text-foreground">
          You must sign in as a rider to go online.
        </div>
        <Link
          href="/login"
          className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm"
        >
          Sign in
        </Link>
      </div>
    );
  }
  return <RiderShift riderId={user.profile_id} />;
}

function RiderShift({ riderId }: { riderId: string }) {
  const [mode, setMode] = useState<RiderMode>("offline");
  const [riderCoord, setRiderCoord] = useState<LngLat | null>(null);
  const [offer, setOffer] = useState<PendingOffer | null>(null);
  const [assignedOrderId, setAssignedOrderId] = useState<string | null>(null);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState<RiderStats>({
    shiftEarningsCents: 0,
    shiftDeliveries: 0,
    shiftSeconds: 0,
    acceptanceRate: 1,
  });

  // Offers already answered or timed out; the server may keep listing them.
  const dismissedRef = useRef(new Set<string>());
  const answeredRef = useRef({ accepted: 0, total: 0 });
  const online = mode !== "offline";

  // Location watcher plus heartbeat: a stationary rider gets no GPS events but
  // must keep pinging, or the server marks them offline.
  useEffect(() => {
    if (!online) return;
    if (!("geolocation" in navigator)) {
      const id = window.setTimeout(() => {
        setErrorBanner("This browser does not support location.");
        setMode("offline");
      });
      return () => window.clearTimeout(id);
    }

    let latest: LocationPing | null = null;
    let lastSentAt = 0;
    const send = () => {
      if (!latest || Date.now() - lastSentAt < MIN_PING_GAP_MS) return;
      lastSentAt = Date.now();
      sendLocation(riderId, latest).catch((e: unknown) => setErrorBanner(errorMessage(e)));
    };

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        latest = {
          lat: coords.latitude,
          lng: coords.longitude,
          accuracy_m: coords.accuracy,
          heading: Number.isFinite(coords.heading) ? (coords.heading ?? undefined) : undefined,
          speed_mps: coords.speed ?? undefined,
        };
        setRiderCoord([coords.longitude, coords.latitude]);
        send();
      },
      (err) => {
        setErrorBanner(`Location unavailable: ${err.message}`);
        if (err.code === err.PERMISSION_DENIED) setMode((m) => (m === "on_delivery" ? m : "offline"));
      },
      { enableHighAccuracy: true },
    );
    const heartbeat = window.setInterval(send, HEARTBEAT_MS);

    return () => {
      navigator.geolocation.clearWatch(watchId);
      window.clearInterval(heartbeat);
    };
  }, [online, riderId]);

  // Offer polling while idle.
  useEffect(() => {
    if (mode !== "online" || offer) return;
    let stopped = false;
    const id = window.setInterval(async () => {
      try {
        const offers = await fetchOffers(riderId);
        const next = offers.find((o) => !dismissedRef.current.has(o.offer_id));
        if (!stopped && next) setOffer(next);
      } catch (e) {
        if (!stopped) setErrorBanner(errorMessage(e));
      }
    }, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [mode, offer, riderId]);

  // Drop an unanswered offer before the server expires it.
  useEffect(() => {
    if (!offer) return;
    const id = window.setTimeout(() => {
      dismissedRef.current.add(offer.offer_id);
      setOffer(null);
    }, OFFER_VISIBLE_MS);
    return () => window.clearTimeout(id);
  }, [offer]);

  // The order is only readable once assigned to this rider; retry until loaded.
  useEffect(() => {
    if (!assignedOrderId) return;
    let stopped = false;
    let timer: number | undefined;
    const load = async () => {
      try {
        const order = await fetchOrder(assignedOrderId);
        if (stopped) return;
        setDelivery({ order, phase: "to_restaurant" });
        setAssignedOrderId(null);
      } catch (e) {
        if (stopped) return;
        setErrorBanner(errorMessage(e));
        timer = window.setTimeout(load, POLL_MS);
      }
    };
    void load();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [assignedOrderId]);

  // Shift timer
  useEffect(() => {
    if (!online) return;
    const id = window.setInterval(() => {
      setStats((s) => ({ ...s, shiftSeconds: s.shiftSeconds + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [online]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3_000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const handleToggle = () => {
    setMode((m) => (m === "offline" ? "online" : "offline"));
    setOffer(null);
  };

  const recordAnswer = (offerId: string, accepted: boolean) => {
    dismissedRef.current.add(offerId);
    const answered = answeredRef.current;
    answered.total += 1;
    if (accepted) answered.accepted += 1;
    setStats((s) => ({ ...s, acceptanceRate: answered.accepted / answered.total }));
  };

  const handleAccept = async (o: PendingOffer) => {
    setBusy(true);
    try {
      const { order_id } = await acceptOffer(riderId, o.offer_id);
      recordAnswer(o.offer_id, true);
      setOffer(null);
      setMode("on_delivery");
      setAssignedOrderId(order_id);
    } catch (e) {
      if (e instanceof ApiError && (e.status === 409 || e.status === 410)) {
        dismissedRef.current.add(o.offer_id);
        setOffer(null);
        setToast(e.status === 410 ? "Offer expired" : "Offer taken");
      } else {
        setErrorBanner(errorMessage(e));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDecline = (o: PendingOffer) => {
    recordAnswer(o.offer_id, false);
    setOffer(null);
  };

  // Returns to idle only if the server took the change; otherwise the delivery stays.
  const changeStatus = async (
    status: "PICKED_UP" | "DELIVERED" | "CANCELLED",
    reason?: string,
  ) => {
    if (!delivery) return;
    setBusy(true);
    try {
      await updateOrderStatus(delivery.order.id, status, reason);
      setErrorBanner(null);
      if (status === "PICKED_UP") {
        setDelivery({ ...delivery, phase: "to_customer" });
        return;
      }
      if (status === "DELIVERED") {
        setStats((s) => ({
          ...s,
          shiftEarningsCents: s.shiftEarningsCents + payoutCents(delivery.order),
          shiftDeliveries: s.shiftDeliveries + 1,
        }));
      }
      setDelivery(null);
      setMode("online");
    } catch (e) {
      setErrorBanner(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const active = useMemo<ActiveDelivery | null>(() => {
    if (!delivery) return null;
    const { order, phase } = delivery;
    const pickup: LngLat = [order.pickup_lng, order.pickup_lat];
    const drop: LngLat = [order.drop_lng, order.drop_lat];
    const coord = riderCoord ?? DEFAULT_COORD;
    return {
      orderId: order.id,
      phase,
      restaurant: {
        name: `Restaurant · ${order.restaurant_id.slice(0, 6)}`,
        address: formatCoord(order.pickup_lat, order.pickup_lng),
        coord: pickup,
      },
      customer: { address: formatCoord(order.drop_lat, order.drop_lng), coord: drop },
      payoutCents: payoutCents(order),
      nextStopEtaSeconds: 0,
      riderCoord: coord,
      route: [coord, phase === "to_restaurant" ? pickup : drop],
    };
  }, [delivery, riderCoord]);

  return (
    <div className="flex h-[calc(100dvh-79px)] w-full overflow-hidden">
      <ShiftPanel mode={mode} onToggle={handleToggle} stats={stats} />

      <div className="relative flex-1">
        <RiderMap
          riderCoord={riderCoord ?? DEFAULT_COORD}
          route={active?.route ?? null}
          restaurant={active?.restaurant ?? null}
          customer={active?.customer ?? null}
        />

        {(active || errorBanner) && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-30">
            {errorBanner && (
              <div
                role="alert"
                className="pointer-events-auto mx-4 mt-4 flex items-center justify-between gap-3 rounded-xl border border-primary/40 bg-background/95 px-4 py-2 text-sm text-foreground shadow-sm"
              >
                <span>{errorBanner}</span>
                <button type="button" aria-label="Dismiss error" onClick={() => setErrorBanner(null)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            {active && <ActiveDeliveryBar delivery={active} />}
          </div>
        )}

        {mode === "offline" && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="pointer-events-auto flex max-w-sm flex-col items-center gap-4 rounded-2xl border border-border-strong/40 bg-background/80 px-8 py-8 text-center backdrop-blur-xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Power className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <div className="font-display text-2xl text-foreground">Ready when you are</div>
                <div className="mt-1 text-sm text-muted-foreground">
                  Go online to start receiving dispatch offers near you.
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggle}
                className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm"
              >
                Go online
              </button>
            </div>
          </div>
        )}

        {mode === "online" && !offer && !errorBanner && (
          <StatusPill className="left-1/2 top-6 -translate-x-1/2">
            {riderCoord ? "waiting for the next offer in your H3 cell" : "waiting for your location"}
          </StatusPill>
        )}

        {offer && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 z-30 flex justify-center px-4">
            <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-border-strong/40 bg-card/95 p-4 shadow-sm backdrop-blur-xl">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                <span className="live-dot" />
                New offer · #{offer.order_id.slice(0, 8)}
              </div>
              <div className="mt-2 text-sm text-muted-foreground">
                Pickup and drop details appear once you accept.
              </div>
              <div className="mt-4 grid grid-cols-5 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDecline(offer)}
                  className="col-span-2 rounded-xl border border-border px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground disabled:opacity-60"
                >
                  Decline
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAccept(offer)}
                  className="col-span-3 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-sm disabled:opacity-60"
                >
                  Accept offer
                </button>
              </div>
            </div>
          </div>
        )}

        {delivery && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 z-30 flex justify-center px-4">
            <div className="pointer-events-auto flex w-full max-w-md gap-2 rounded-2xl border border-border-strong/40 bg-card/95 p-3 shadow-sm backdrop-blur-xl">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  changeStatus(delivery.phase === "to_restaurant" ? "PICKED_UP" : "DELIVERED")
                }
                className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-sm disabled:opacity-60"
              >
                {delivery.phase === "to_restaurant" ? "I've picked up" : "Delivered"}
              </button>
            </div>
          </div>
        )}

        {toast && (
          <StatusPill className="bottom-6 left-1/2 -translate-x-1/2">{toast}</StatusPill>
        )}

        {online && !delivery && !errorBanner && (
          <StatusPill className="right-5 top-16">rider · live</StatusPill>
        )}
      </div>
    </div>
  );
}

function StatusPill({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div
      role="status"
      className={`pointer-events-none absolute z-20 flex items-center gap-2 whitespace-nowrap rounded-full border border-border-strong/40 bg-background/80 px-3 py-1.5 text-[11px] font-mono text-muted-foreground backdrop-blur ${className}`}
    >
      <span className="live-dot" />
      {children}
    </div>
  );
}

function payoutCents(order: OrderDetail): number {
  return Math.round(order.total * 10);
}

function formatCoord(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

function errorMessage(e: unknown): string {
  return e instanceof ApiError ? e.message : "Could not reach the server.";
}
