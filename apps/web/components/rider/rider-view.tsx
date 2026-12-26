"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Power } from "lucide-react";
import { RiderMap } from "@/components/rider/rider-map";
import { OfferCard } from "@/components/rider/offer-card";
import { ActiveDeliveryBar } from "@/components/rider/active-delivery-bar";
import { ShiftPanel } from "@/components/rider/shift-panel";
import {
  getInitialRiderStats,
  riderHome,
  runDelivery,
  subscribeOfferStream,
} from "@/lib/demo/rider-stream";
import type { LngLat } from "@/lib/types/order";
import type {
  ActiveDelivery,
  DispatchOffer,
  RiderMode,
  RiderStats,
} from "@/lib/types/rider";

export function RiderView() {
  const [mode, setMode] = useState<RiderMode>("offline");
  const [offer, setOffer] = useState<DispatchOffer | null>(null);
  const [delivery, setDelivery] = useState<ActiveDelivery | null>(null);
  const [stats, setStats] = useState<RiderStats>(() => getInitialRiderStats());
  const [riderCoord, setRiderCoord] = useState<LngLat>(() => riderHome());

  const deliveryCancelRef = useRef<(() => void) | null>(null);

  // Subscribe to offers while online and not already on a delivery
  useEffect(() => {
    if (mode !== "online") return;
    const unsubscribe = subscribeOfferStream((o) => {
      setOffer((cur) => (cur ? cur : o));
    });
    return unsubscribe;
  }, [mode]);

  // Shift timer
  useEffect(() => {
    if (mode === "offline") return;
    const id = window.setInterval(() => {
      setStats((s) => ({ ...s, shiftSeconds: s.shiftSeconds + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode]);

  // Drift rider around a touch while idle online, for a sense of life
  useEffect(() => {
    if (mode === "offline" || delivery) return;
    const home = riderHome();
    const id = window.setInterval(() => {
      const jitter = () => (Math.random() - 0.5) * 0.0006;
      setRiderCoord([home[0] + jitter(), home[1] + jitter()]);
    }, 2000);
    return () => window.clearInterval(id);
  }, [mode, delivery]);

  const handleToggle = () => {
    setMode((m) => (m === "offline" ? "online" : "offline"));
    setOffer(null);
  };

  const handleAccept = useCallback((o: DispatchOffer) => {
    setOffer(null);
    setMode("on_delivery");
    deliveryCancelRef.current?.();
    deliveryCancelRef.current = runDelivery(
      o,
      (d) => {
        setDelivery(d);
        // move rider along the virtual leg
        const from =
          d.phase === "to_restaurant" || d.phase === "at_restaurant"
            ? riderHome()
            : d.restaurant.coord;
        const to =
          d.phase === "to_restaurant" || d.phase === "at_restaurant"
            ? d.restaurant.coord
            : d.customer.coord;
        // approximate 0..1 within the phase
        const phaseT = 1 - d.nextStopEtaSeconds / 40;
        const t = Math.max(0, Math.min(1, phaseT));
        setRiderCoord([
          from[0] + (to[0] - from[0]) * t,
          from[1] + (to[1] - from[1]) * t,
        ]);
      },
      (d) => {
        // Delivery complete
        setStats((s) => ({
          ...s,
          shiftEarningsCents: s.shiftEarningsCents + d.payoutCents,
          shiftDeliveries: s.shiftDeliveries + 1,
        }));
        setDelivery(null);
        setMode("online");
        setRiderCoord(d.customer.coord);
      },
    );
  }, []);

  const handleDecline = (o: DispatchOffer) => {
    setOffer((cur) => (cur && cur.id === o.id ? null : cur));
  };

  return (
    <div className="flex h-[calc(100dvh-56px)] w-full overflow-hidden">
      <ShiftPanel mode={mode} onToggle={handleToggle} stats={stats} />

      <div className="relative flex-1">
        <RiderMap
          riderCoord={riderCoord}
          restaurant={delivery?.restaurant ?? null}
          customer={delivery?.customer ?? null}
        />

        {/* Top bar */}
        {delivery && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20">
            <ActiveDeliveryBar delivery={delivery} />
          </div>
        )}

        {/* Offline hero */}
        {mode === "offline" && !delivery && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="pointer-events-auto flex max-w-sm flex-col items-center gap-4 rounded-2xl border border-border-strong/40 bg-background/80 px-8 py-8 text-center backdrop-blur-xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Power className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <div className="font-display text-2xl text-foreground">
                  Ready when you are
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  Go online to start receiving dispatch offers near you.
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggle}
                className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-[0_0_30px_oklch(0.667_0.2_29/0.4)]"
              >
                Go online
              </button>
            </div>
          </div>
        )}

        {/* Idle online hint */}
        {mode === "online" && !offer && !delivery && (
          <div className="pointer-events-none absolute left-1/2 top-6 z-10 -translate-x-1/2">
            <div className="flex items-center gap-2 rounded-full border border-border-strong/40 bg-background/80 px-3 py-1.5 text-[11px] font-mono text-muted-foreground backdrop-blur">
              <span className="live-dot" />
              waiting for the next offer in your H3 cell
            </div>
          </div>
        )}

        {/* Floating offer */}
        {offer && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 z-30 flex justify-center px-4">
            <div className="pointer-events-auto w-full max-w-md">
              <OfferCard
                offer={offer}
                onAccept={handleAccept}
                onDecline={handleDecline}
              />
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute top-5 right-5 z-20 flex items-center gap-2 rounded-full border border-border-strong/40 bg-background/80 px-3 py-1.5 text-[11px] font-mono text-muted-foreground backdrop-blur">
          <span className="live-dot" />
          <span>rider · synthetic stream</span>
        </div>
      </div>
    </div>
  );
}
