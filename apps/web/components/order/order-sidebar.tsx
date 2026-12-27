"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MessageCircle, Phone } from "lucide-react";
import type { OrderSnapshot, OrderStatus } from "@/lib/types/order";
import { STATUS_HINTS, STATUS_LABELS, STATUS_ORDER } from "@/lib/types/order";
import type { AuthUser } from "@/lib/auth/client";
import { useSession } from "@/lib/auth/hooks";
import { ApiError, transitionOrder, type ApiOrderStatus } from "@/lib/order/status";

interface Props {
  order: OrderSnapshot;
  onOpenSupport: () => void;
  onOptimisticStatus?: (s: OrderStatus) => void;
}

export function OrderSidebar({ order, onOpenSupport, onOptimisticStatus }: Props) {
  const { user } = useSession();
  const mins = Math.floor(order.etaSeconds / 60);
  const secs = String(order.etaSeconds % 60).padStart(2, "0");
  const currentIdx = STATUS_ORDER.indexOf(order.status);

  return (
    <aside className="flex h-full w-full flex-col overflow-y-auto border-r border-border bg-background/95 backdrop-blur-xl lg:w-[420px]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Home</span>
        </Link>
        <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Order #{order.id}
        </span>
      </div>

      {/* ETA */}
      <div className="border-b border-border px-5 pt-6 pb-5">
        <div className="mb-1 flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          <span className="live-dot" />
          <span>{STATUS_LABELS[order.status]}</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-6xl tabular-nums text-foreground">
            {mins}
            <span className="text-foreground">:</span>
            {secs}
          </span>
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            min
          </span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {STATUS_HINTS[order.status]}
        </p>
      </div>

      {/* Timeline */}
      <div className="border-b border-border px-5 py-6">
        <div className="mb-4 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          Timeline
        </div>
        <ol className="relative space-y-3">
          <div
            className="absolute left-[11px] top-3 bottom-3 w-px bg-border"
            aria-hidden
          />
          {STATUS_ORDER.map((s, idx) => {
            const done = idx < currentIdx;
            const active = idx === currentIdx;
            return (
              <li key={s} className="relative flex items-start gap-3">
                <span
                  className={[
                    "relative z-10 mt-0.5 flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full border transition-all",
                    active
                      ? "border-foreground bg-foreground/10"
                      : done
                        ? "border-foreground/60 bg-foreground/40"
                        : "border-border bg-background",
                  ].join(" ")}
                >
                  {done && !active && (
                    <svg
                      viewBox="0 0 10 10"
                      className="h-3 w-3 text-background"
                    >
                      <path
                        d="M2 5 L4.5 7 L8 3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                  {active && (
                    <span className="h-2 w-2 rounded-full bg-foreground animate-pulse" />
                  )}
                </span>
                <div className="flex-1 pt-1">
                  <div
                    className={[
                      "text-sm leading-tight",
                      active || done
                        ? "text-foreground"
                        : "text-muted-foreground",
                    ].join(" ")}
                  >
                    {STATUS_LABELS[s]}
                  </div>
                  <div className="font-mono text-[10px] text-muted-foreground">
                    {STATUS_HINTS[s]}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Rider */}
      <div className="border-b border-border px-5 py-5">
        <div className="mb-3 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          Your rider
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-base font-medium">
              {order.rider.name[0]}
            </div>
            <div className="leading-tight">
              <div className="text-sm font-medium text-foreground">
                {order.rider.name}
              </div>
              <div className="font-mono text-[11px] text-muted-foreground">
                ★ {order.rider.rating.toFixed(2)} · {order.rider.mode}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/50 text-muted-foreground transition hover:text-foreground hover:border-border-strong"
            aria-label="Call rider"
          >
            <Phone className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Items */}
      <div className="border-b border-border px-5 py-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            {order.restaurant.name}
          </span>
          <span className="font-mono text-[11px] text-muted-foreground">
            {order.items.length} items
          </span>
        </div>
        <ul className="space-y-2">
          {order.items.map((it) => (
            <li key={it.name} className="flex justify-between text-sm">
              <span className="text-foreground">
                <span className="font-mono text-muted-foreground">
                  {it.qty}×
                </span>{" "}
                {it.name}
              </span>
              <span className="font-mono tabular-nums text-muted-foreground">
                ${(it.price / 100).toFixed(2)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1 border-t border-border pt-3 text-xs">
          <Row k="Subtotal" v={order.subtotalCents} />
          <Row k="Delivery" v={order.feeCents} />
          <Row k="Total" v={order.totalCents} bold />
        </div>
      </div>

      {/* Order actions */}
      {user && order.id !== "demo" && (
        <OrderActions
          key={order.id}
          order={order}
          role={user.role}
          onOptimisticStatus={onOptimisticStatus}
        />
      )}

      {/* Actions */}
      <div className="mt-auto flex flex-col gap-2 px-5 py-5">
        <button
          type="button"
          onClick={onOpenSupport}
          className="group inline-flex items-center justify-center gap-2 rounded-lg border border-border-strong/60 bg-card/40 px-4 py-3 text-sm text-foreground transition hover:bg-card/70"
        >
          <MessageCircle className="h-4 w-4 text-foreground" />
          Ask support
          <span className="ml-1 rounded border border-border px-1.5 py-[1px] font-mono text-[10px] uppercase tracking-wider text-muted-foreground group-hover:text-foreground">
            AI
          </span>
        </button>
      </div>
    </aside>
  );
}

// Keys are lowercase: the live stream may send backend names (e.g. "ACCEPTED")
// as well as the frontend's OrderStatus values.
const API_STATUS: Record<string, ApiOrderStatus> = {
  placed: "PLACED",
  paid: "PLACED",
  dispatched: "ACCEPTED",
  accepted: "ACCEPTED",
  ready: "READY",
  picked_up: "PICKED_UP",
  on_the_way: "PICKED_UP",
  arriving: "PICKED_UP",
  delivered: "DELIVERED",
  cancelled: "CANCELLED",
};

interface Action {
  label: string;
  to: ApiOrderStatus;
  optimistic: OrderStatus;
  danger?: boolean;
  reason?: () => string | null | undefined; // null aborts the action
}

function actionsFor(role: AuthUser["role"], status: ApiOrderStatus): Action[] {
  if (role === "customer" && status === "PLACED") {
    return [
      {
        label: "Cancel order",
        to: "CANCELLED",
        optimistic: "cancelled",
        danger: true,
        reason: () => {
          const r = window.prompt("Reason? (optional)");
          return r === null ? null : r.trim().slice(0, 500) || undefined;
        },
      },
    ];
  }
  if (role === "restaurant" && status === "PLACED") {
    return [
      { label: "Accept order", to: "ACCEPTED", optimistic: "dispatched" },
      {
        label: "Decline",
        to: "CANCELLED",
        optimistic: "cancelled",
        danger: true,
        reason: () => "restaurant declined",
      },
    ];
  }
  if (role === "restaurant" && status === "ACCEPTED") {
    return [{ label: "Mark ready", to: "READY", optimistic: "dispatched" }];
  }
  return [];
}

function OrderActions({
  order,
  role,
  onOptimisticStatus,
}: {
  order: OrderSnapshot;
  role: AuthUser["role"];
  onOptimisticStatus?: (s: OrderStatus) => void;
}) {
  const [pending, setPending] = useState<ApiOrderStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Status we already acted on; hides the buttons until the order moves on.
  const [actedOn, setActedOn] = useState<OrderStatus | null>(null);

  const current = API_STATUS[order.status.toLowerCase()];
  const actions = actedOn === order.status ? [] : actionsFor(role, current);
  if (actions.length === 0) return null;

  const run = async (action: Action) => {
    const reason = action.reason?.();
    if (reason === null) return;
    setPending(action.to);
    setError(null);
    try {
      await transitionOrder(order.id, action.to, reason);
      setActedOn(order.status);
      onOptimisticStatus?.(action.optimistic);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reach the server. Try again.");
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="border-b border-border px-5 py-5">
      <div className="mb-3 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
        Order actions
      </div>
      <div className="flex flex-col gap-2">
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={() => run(a)}
            disabled={pending !== null}
            className={`rounded-lg border px-4 py-3 text-sm transition disabled:opacity-40 ${
              a.danger
                ? "border-red-500/50 text-red-500 hover:bg-red-500/10"
                : "border-primary bg-primary text-primary-foreground hover:opacity-90"
            }`}
          >
            {pending === a.to ? "Working…" : a.label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}

function Row({ k, v, bold }: { k: string; v: number; bold?: boolean }) {
  return (
    <div
      className={`flex justify-between ${bold ? "text-foreground" : "text-muted-foreground"}`}
    >
      <span>{k}</span>
      <span className="font-mono tabular-nums">${(v / 100).toFixed(2)}</span>
    </div>
  );
}
