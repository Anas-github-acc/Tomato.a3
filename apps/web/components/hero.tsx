import Link from "next/link";
import { ArrowRight, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { HeroMap } from "@/components/hero-map";

export function Hero() {
  return (
    <section className="relative border-b border-border">
      <div className="absolute inset-0 bg-hairline pointer-events-none" />
      <div className="absolute inset-0 bg-warm-glow pointer-events-none" />
      <div className="absolute inset-0 bg-noise pointer-events-none opacity-60" />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 pt-20 pb-24 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-28 lg:pb-32">
        {/* Left: editorial */}
        <div className="flex flex-col justify-center">
          <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card/40 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <span className="live-dot" />
            <span className="font-mono tracking-tight">
              1,284 orders in motion right now
            </span>
          </div>

          <h1 className="font-display text-6xl leading-[0.95] text-foreground sm:text-7xl md:text-8xl">
            Food,
            <br />
            <span className="italic text-primary">moving.</span>
          </h1>

          <p className="mt-7 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
            Dispatch, tracking, and support for a city doing{" "}
            <span className="text-foreground">50,000 orders a day</span>. One Go
            binary, Redis Streams, and an idempotent payment gate — now with a
            frontend that shows the work.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              href="/order/demo"
              className={cn(
                "group inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground shadow-[0_0_30px_oklch(0.667_0.2_29/0.35)] transition hover:bg-primary/90"
              )}
            >
              Track a live order
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/rider"
              className="inline-flex items-center gap-2 rounded-lg border border-border-strong/60 bg-card/30 px-5 py-3 text-sm font-medium text-foreground transition hover:bg-card/60"
            >
              Open rider view
            </Link>
          </div>

          {/* Stat micro-row */}
          <dl className="mt-14 grid max-w-md grid-cols-3 gap-6 border-t border-border pt-6">
            <Stat value="50k" label="orders / day" />
            <Stat value="240ms" label="p99 dispatch" />
            <Stat value="12" label="cities, Day 1" />
          </dl>
        </div>

        {/* Right: live map card */}
        <div className="relative flex items-center">
          <div
            className="absolute -inset-10 bg-warm-glow blur-3xl"
            aria-hidden
          />
          <div className="relative w-full">
            <HeroMap />
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground font-mono">
              <span className="flex items-center gap-1.5">
                <Zap className="h-3 w-3 text-primary" />
                live demo · sample route
              </span>
              <span>SSE · deck.gl-ready</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <dt className="font-mono text-2xl font-medium tabular-nums text-foreground">
        {value}
      </dt>
      <dd className="mt-1 text-[11px] uppercase tracking-wider text-muted-foreground">
        {label}
      </dd>
    </div>
  );
}
