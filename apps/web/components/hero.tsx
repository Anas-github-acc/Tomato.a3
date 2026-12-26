"use client";

import { useEffect } from "react";
import Link from "next/link";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

const CHIPS = ["dispatch", "routing", "SSE", "geocoding", "webhooks", "SMS"];

const ROWS = [
  ["p99", "238ms"],
  ["cities", "12"],
  ["active riders", "4,812"],
];

export function Hero() {
  return (
    <section>
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-6 py-24 lg:grid-cols-[1.1fr_0.9fr] lg:px-28 lg:py-32">
        <div>
          <div className="mb-6 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Dispatch platform
          </div>
          <h1 className="font-display text-6xl text-foreground sm:text-7xl xl:text-8xl">
            Food that moves <span className="italic text-accent">before</span> it gets cold.
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">
            Tomato is the dispatch backend for food delivery: it matches riders, plots routes and
            streams every order live, 50,000 times a day.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
            >
              Start dispatching
            </Link>
            <Link
              href="/order/demo"
              className="rounded-md border border-border px-5 py-3 text-sm font-medium transition-colors hover:bg-muted"
            >
              See live demo
            </Link>
          </div>

          <ul className="mt-10 flex flex-wrap gap-2">
            {CHIPS.map((c) => (
              <li key={c} className="rounded-full border border-border px-3 py-1 font-mono text-[11px] text-muted-foreground">
                {c}
              </li>
            ))}
          </ul>
        </div>

        <LiveStats />
      </div>
    </section>
  );
}

function LiveStats() {
  const count = useMotionValue(1247);
  const label = useTransform(count, (v) => Math.round(v).toLocaleString("en-US"));
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    count.set(0);
    const controls = animate(count, 1247, { duration: 1.4, ease: "easeOut" });
    return () => controls.stop();
  }, [count, reduced]);

  return (
    <div className="rounded-xl border border-border bg-background p-8">
      <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        <span className="relative flex h-2 w-2" aria-hidden>
          <span className="absolute inset-0 rounded-full bg-emerald-500/60 motion-safe:animate-ping" />
          <span className="relative h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        Live · last 60s
      </div>
      <div className="mt-6 flex items-baseline gap-3">
        <motion.span className="font-display text-7xl tabular-nums">{label}</motion.span>
        <span className="text-sm text-muted-foreground">orders/min</span>
      </div>
      <dl className="mt-8 divide-y divide-border border-t border-border font-mono text-xs">
        {ROWS.map(([k, v]) => (
          <div key={k} className="flex justify-between py-3">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
