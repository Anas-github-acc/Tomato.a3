"use client";

import { useEffect, useState } from "react";
import { makeInitialSnapshot } from "@/lib/demo/order-stream";
import { subscribeOrder } from "@/lib/order/subscribe";
import type { OrderSnapshot } from "@/lib/types/order";
import { LiveMap } from "@/components/order/live-map";
import { OrderSidebar } from "@/components/order/order-sidebar";
import { SupportSheet } from "@/components/order/support-sheet";

interface Props {
  id: string;
}

const API_URL =
  typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : undefined;

export function OrderView({ id }: Props) {
  const [order, setOrder] = useState<OrderSnapshot>(() => makeInitialSnapshot(id));
  const [supportOpen, setSupportOpen] = useState(false);
  const isDemo = !API_URL || id === "demo";

  useEffect(() => {
    const unsubscribe = subscribeOrder(id, setOrder);
    return unsubscribe;
  }, [id]);

  return (
    <div className="flex h-[calc(100dvh-79px)] w-full overflow-hidden">
      <OrderSidebar
        order={order}
        onOpenSupport={() => setSupportOpen(true)}
        onOptimisticStatus={(s) => setOrder((o) => ({ ...o, status: s }))}
      />

      <div className="relative flex-1">
        <LiveMap
          route={order.route}
          riderCoord={order.riderCoord}
          routeProgress={order.routeProgress}
          restaurant={order.restaurant}
          customer={order.customer}
        />

        {/* Floating stream badge */}
        <div className="pointer-events-none absolute top-5 right-5 flex items-center gap-2 rounded-full border border-border-strong/40 bg-background/80 px-3 py-1.5 text-[11px] font-mono text-muted-foreground backdrop-blur">
          <span className="live-dot" />
          <span>{isDemo ? "demo · sample order" : "live"}</span>
        </div>
      </div>

      <SupportSheet
        open={supportOpen}
        onClose={() => setSupportOpen(false)}
        order={order}
      />
    </div>
  );
}
