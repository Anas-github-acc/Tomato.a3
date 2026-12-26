"use client";

import { Navigation, Phone } from "lucide-react";
import type { ActiveDelivery } from "@/lib/types/rider";

const PHASE_LABEL: Record<ActiveDelivery["phase"], string> = {
  to_restaurant: "Head to pickup",
  at_restaurant: "Pick up order",
  to_customer: "On the way to drop",
  arriving: "Arriving at drop",
};

const PHASE_HINT: Record<ActiveDelivery["phase"], string> = {
  to_restaurant: "Show rider card on arrival",
  at_restaurant: "Bag ready · tap confirm",
  to_customer: "Hand to customer",
  arriving: "Within 1 block",
};

interface Props {
  delivery: ActiveDelivery;
}

export function ActiveDeliveryBar({ delivery }: Props) {
  const stopLabel =
    delivery.phase === "to_customer" || delivery.phase === "arriving"
      ? delivery.customer.address
      : delivery.restaurant.name;
  const eta = formatEta(delivery.nextStopEtaSeconds);

  return (
    <div className="pointer-events-auto mx-4 mt-4 overflow-hidden rounded-2xl border border-border-strong/40 bg-background/80 backdrop-blur-xl shadow-[0_20px_60px_oklch(0_0_0/0.4)]">
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-3">
        <div className="relative">
          <span className="absolute inset-0 animate-ping rounded-full bg-primary/40" />
          <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Navigation className="h-4 w-4" />
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-primary">
            <span className="live-dot" />
            {PHASE_LABEL[delivery.phase]}
          </div>
          <div className="truncate text-sm font-medium text-foreground">
            {stopLabel}
          </div>
          <div className="truncate text-[11px] text-muted-foreground">
            {PHASE_HINT[delivery.phase]} · ${(delivery.payoutCents / 100).toFixed(2)} payout
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="font-display text-2xl leading-none text-foreground tabular-nums">
              {eta}
            </div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              to stop
            </div>
          </div>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-border-strong"
            aria-label="Call customer"
          >
            <Phone className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function formatEta(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
