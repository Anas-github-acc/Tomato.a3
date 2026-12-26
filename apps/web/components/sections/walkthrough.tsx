"use client";

import { useEffect, useState } from "react";

const STEPS = [
  { key: "placed", label: "Placed", hint: "Idempotency-Key accepted" },
  { key: "paid", label: "Paid", hint: "signed webhook validated" },
  { key: "dispatched", label: "Dispatched", hint: "H3 ring 2 · nearest rider" },
  { key: "picked_up", label: "Picked up", hint: "SSE: status update" },
  { key: "delivered", label: "Delivered", hint: "offer closed · streams acked" },
];

export function Walkthrough() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(
      () => setI((prev) => (prev + 1) % STEPS.length),
      1800,
    );
    return () => clearInterval(t);
  }, []);

  return (
    <section className="relative border-b border-border bg-background">
      <div className="mx-auto max-w-7xl px-6 py-24 lg:py-32">
        <div className="mb-10 grid grid-cols-1 gap-8 md:grid-cols-[1fr_1.4fr]">
          <div>
            <div className="mb-3 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              See it work
            </div>
            <h2 className="font-display text-4xl text-foreground sm:text-5xl md:text-6xl">
              One order,
              <br />
              <span className="italic text-primary">one timeline</span>.
            </h2>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Every state transition is a Postgres row, a Redis Streams entry,
              and a Server-Sent Event. The frontend never has to guess.
            </p>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-border bg-card/40 p-6 md:p-8">
            <div className="pointer-events-none absolute inset-0 bg-hairline opacity-40" />

            <div className="relative">
              <div className="mb-6 flex items-center justify-between text-xs">
                <span className="font-mono uppercase tracking-wider text-muted-foreground">
                  Order #A7F3-21
                </span>
                <span className="font-mono text-muted-foreground">
                  /api/orders/A7F321/status
                </span>
              </div>

              <ol className="relative space-y-3">
                {/* Vertical rail */}
                <div
                  className="absolute left-[11px] top-3 bottom-3 w-px bg-border"
                  aria-hidden
                />
                {STEPS.map((s, idx) => {
                  const done = idx < i;
                  const active = idx === i;
                  return (
                    <li
                      key={s.key}
                      className="relative flex items-start gap-4 pl-0"
                    >
                      <span
                        className={[
                          "relative z-10 mt-1 flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full border transition-all",
                          active
                            ? "border-primary bg-primary/10"
                            : done
                              ? "border-primary/60 bg-primary/40"
                              : "border-border bg-background",
                        ].join(" ")}
                      >
                        {done && !active && (
                          <svg
                            viewBox="0 0 10 10"
                            className="h-3 w-3 text-primary-foreground"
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
                          <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                        )}
                      </span>

                      <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3 pt-1">
                        <div>
                          <div
                            className={[
                              "text-sm transition-colors",
                              active || done
                                ? "text-foreground"
                                : "text-muted-foreground",
                            ].join(" ")}
                          >
                            {s.label}
                          </div>
                          <div className="font-mono text-[11px] text-muted-foreground">
                            {s.hint}
                          </div>
                        </div>
                        <div className="font-mono text-[11px] tabular-nums text-muted-foreground">
                          {active ? "now" : done ? "✓" : "—"}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
