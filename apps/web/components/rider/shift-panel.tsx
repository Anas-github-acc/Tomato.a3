"use client";

import { Zap } from "lucide-react";
import type { RiderStats } from "@/lib/types/rider";

interface Props {
  mode: "offline" | "online" | "on_delivery";
  onToggle: () => void;
  stats: RiderStats;
}

export function ShiftPanel({ mode, onToggle, stats }: Props) {
  const online = mode !== "offline";
  const shiftHours = Math.floor(stats.shiftSeconds / 3600);
  const shiftMins = Math.floor((stats.shiftSeconds % 3600) / 60);

  return (
    <div className="w-[380px] flex-none border-r border-border/40 bg-background">
      <div className="border-b border-border/40 px-6 py-5">
        <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
          <span
            className={`h-1.5 w-1.5 rounded-full ${online ? "bg-foreground" : "bg-muted-foreground"}`}
          />
          Rider · Marcos
        </div>
        <div className="mt-2 flex items-center justify-between">
          <div>
            <div className="font-display text-3xl text-foreground">
              {online ? (mode === "on_delivery" ? "On delivery" : "You're online") : "You're offline"}
            </div>
            <div className="text-xs text-muted-foreground">
              {mode === "on_delivery"
                ? "Finish this run to pick up more offers"
                : online
                  ? "Listening for nearby offers"
                  : "Go online to start receiving offers"}
            </div>
          </div>
          <button
            type="button"
            onClick={onToggle}
            disabled={mode === "on_delivery"}
            className={`relative inline-flex h-8 w-16 flex-none items-center rounded-full border transition-colors ${
              online
                ? "border-foreground bg-foreground/20"
                : "border-border bg-background"
            } ${mode === "on_delivery" ? "cursor-not-allowed opacity-60" : ""}`}
            aria-label="Toggle online"
          >
            <span
              className={`absolute top-0.5 h-6 w-6 rounded-full transition-transform ${
                online ? "translate-x-[34px] bg-foreground" : "translate-x-0.5 bg-foreground/80"
              }`}
            />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px border-b border-border/40 bg-border/30">
        <Stat label="Shift earnings" value={`$${(stats.shiftEarningsCents / 100).toFixed(2)}`} />
        <Stat label="Deliveries" value={`${stats.shiftDeliveries}`} />
        <Stat label="Shift time" value={`${shiftHours}h ${shiftMins}m`} />
        <Stat
          label="Acceptance"
          value={`${Math.round(stats.acceptanceRate * 100)}%`}
        />
      </div>

      <div className="px-6 py-5">
        <div className="mb-3 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
          Dispatch
        </div>
        <div className="space-y-3 text-xs text-muted-foreground">
          <Row icon={<Zap className="h-3.5 w-3.5 text-foreground" />} label="Idempotent accept">
            One tap per offer. Retries never double-book you.
          </Row>
          <Row icon={<span className="font-mono text-[10px] text-foreground">H3</span>} label="Ring 2 matching">
            Nearest riders first, within a 1 km hex ring.
          </Row>
          <Row icon={<span className="font-mono text-[10px] text-foreground">SSE</span>} label="Live stream">
            Offers push over SSE; location pings every 4 s.
          </Row>
        </div>
      </div>

      <div className="px-6 pb-6 text-[11px] font-mono text-muted-foreground">
        tomato · rider · v0 · synthetic stream
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-background px-6 py-4">
      <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 font-display text-2xl text-foreground tabular-nums">
        {value}
      </div>
    </div>
  );
}

function Row({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-6 w-6 flex-none items-center justify-center rounded border border-border bg-card">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-xs font-medium text-foreground">{label}</div>
        <div className="text-[11px] text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}
