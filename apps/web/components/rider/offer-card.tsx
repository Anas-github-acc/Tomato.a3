"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Clock, MapPin, Package } from "lucide-react";
import type { DispatchOffer } from "@/lib/types/rider";

interface Props {
  offer: DispatchOffer;
  onAccept: (offer: DispatchOffer) => void;
  onDecline: (offer: DispatchOffer) => void;
}

export function OfferCard({ offer, onAccept, onDecline }: Props) {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const msLeft = Math.max(0, offer.expiresAtMs - now);
  const totalMs = 22_000;
  const pct = Math.max(0, Math.min(1, msLeft / totalMs));
  const secondsLeft = Math.ceil(msLeft / 1000);
  const expired = msLeft === 0;

  const payout = (offer.payoutCents + offer.bonusCents) / 100;
  const distanceKm = (offer.totalDistanceM / 1000).toFixed(1);

  useEffect(() => {
    if (expired) onDecline(offer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expired]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border-strong/40 bg-card/95 backdrop-blur-xl shadow-[0_20px_60px_oklch(0_0_0/0.4)]">
      {/* Countdown bar */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-border/40">
        <div
          className="h-full bg-primary transition-[width] duration-200 ease-linear"
          style={{ width: `${pct * 100}%` }}
        />
      </div>

      <div className="flex items-center justify-between px-5 pt-5">
        <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
          <span className="live-dot" />
          New offer · #{offer.orderId}
        </div>
        <div className="flex items-center gap-1 text-[11px] font-mono text-muted-foreground">
          <Clock className="h-3 w-3" />
          {secondsLeft}s
        </div>
      </div>

      <div className="px-5 pt-3 pb-4">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-5xl text-foreground">${payout.toFixed(2)}</span>
          {offer.bonusCents > 0 && (
            <span className="rounded-full border border-warm/40 bg-warm/10 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-warm">
              +${(offer.bonusCents / 100).toFixed(2)} bonus
            </span>
          )}
        </div>
        <div className="mt-1 text-xs font-mono text-muted-foreground">
          {distanceKm} km · {offer.itemCount} items
        </div>
      </div>

      <div className="space-y-3 border-t border-border/40 px-5 py-4">
        <Leg
          icon={<MapPin className="h-4 w-4" />}
          hint="pickup"
          title={offer.restaurant.name}
          sub={offer.restaurant.address}
          distanceM={offer.pickupDistanceM}
          tone="warm"
        />
        <div className="ml-[7px] h-4 border-l border-dashed border-border/60" />
        <Leg
          icon={<Package className="h-4 w-4" />}
          hint="drop"
          title={offer.dropoff.address}
          sub={null}
          distanceM={offer.totalDistanceM - offer.pickupDistanceM}
          tone="foreground"
        />
      </div>

      <div className="grid grid-cols-5 gap-2 border-t border-border/40 p-3">
        <button
          type="button"
          onClick={() => onDecline(offer)}
          className="col-span-2 rounded-xl border border-border bg-transparent px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => onAccept(offer)}
          className="col-span-3 flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-[0_0_30px_oklch(0.667_0.2_29/0.4)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
        >
          Accept offer
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function Leg({
  icon,
  hint,
  title,
  sub,
  distanceM,
  tone,
}: {
  icon: React.ReactNode;
  hint: string;
  title: string;
  sub: string | null;
  distanceM: number;
  tone: "warm" | "foreground";
}) {
  const dotColor = tone === "warm" ? "bg-warm" : "bg-foreground";
  return (
    <div className="flex items-start gap-3">
      <div
        className={`mt-1 flex h-4 w-4 flex-none items-center justify-center rounded-full ring-2 ring-background ${dotColor}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
          {icon}
          <span>{hint}</span>
          <span>·</span>
          <span>{distanceM < 1000 ? `${distanceM} m` : `${(distanceM / 1000).toFixed(1)} km`}</span>
        </div>
        <div className="truncate text-sm font-medium text-foreground">{title}</div>
        {sub && <div className="truncate text-xs text-muted-foreground">{sub}</div>}
      </div>
    </div>
  );
}
