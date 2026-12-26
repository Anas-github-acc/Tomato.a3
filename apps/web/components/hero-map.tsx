"use client";

import { useEffect, useRef, useState } from "react";

const STATUSES = [
  { label: "Preparing", color: "warm" as const, from: 0, to: 0.08 },
  { label: "Picked up", color: "primary" as const, from: 0.08, to: 0.15 },
  { label: "On the way", color: "primary" as const, from: 0.15, to: 0.9 },
  { label: "Arriving", color: "primary" as const, from: 0.9, to: 1 },
];

const CYCLE_SECONDS = 22;

// A curved path through the stylized map (SVG viewBox 400x480).
// Starts at the restaurant pin and ends at the customer pin.
const ROUTE_D =
  "M 60 400 C 60 360 110 340 150 340 L 150 300 C 150 250 200 240 230 240 L 230 180 C 230 150 260 130 290 130 L 340 130 L 340 80";

export function HeroMap() {
  const pathRef = useRef<SVGPathElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [etaSec, setEtaSec] = useState(14 * 60);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const elapsed = ((now - start) / 1000) % CYCLE_SECONDS;
      const t = elapsed / CYCLE_SECONDS;
      setProgress(t);
      if (pathRef.current) {
        const len = pathRef.current.getTotalLength();
        const p = pathRef.current.getPointAtLength(len * t);
        setPos({ x: p.x, y: p.y });
      }
      setEtaSec(Math.max(0, Math.round((1 - t) * 14 * 60)));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const status =
    STATUSES.find((s) => progress >= s.from && progress < s.to) ?? STATUSES[STATUSES.length - 1];

  const mins = Math.floor(etaSec / 60);
  const secs = String(etaSec % 60).padStart(2, "0");

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border-strong/40 bg-card/70 shadow-[0_30px_80px_-30px_oklch(0_0_0/0.8)] backdrop-blur-xl">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
          <span className="live-dot" />
          <span className="uppercase tracking-wider">Order #A7F3-21</span>
        </div>
        <div
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider ${
            status.color === "primary"
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-warm/40 bg-warm/10 text-warm"
          }`}
        >
          {status.label}
        </div>
      </div>

      {/* Map */}
      <div className="relative aspect-[4/5] w-full">
        <svg
          viewBox="0 0 400 480"
          className="absolute inset-0 h-full w-full"
          aria-hidden
        >
          {/* Street grid */}
          <defs>
            <pattern id="streets" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="oklch(0.957 0.008 70 / 0.06)"
                strokeWidth="1"
              />
            </pattern>
            <pattern id="streets-major" width="120" height="120" patternUnits="userSpaceOnUse">
              <path
                d="M 120 0 L 0 0 0 120"
                fill="none"
                stroke="oklch(0.957 0.008 70 / 0.1)"
                strokeWidth="1"
              />
            </pattern>
            <radialGradient id="glow" cx="50%" cy="30%" r="60%">
              <stop offset="0%" stopColor="oklch(0.667 0.2 29 / 0.18)" />
              <stop offset="100%" stopColor="oklch(0.667 0.2 29 / 0)" />
            </radialGradient>
          </defs>

          <rect width="400" height="480" fill="url(#streets)" />
          <rect width="400" height="480" fill="url(#streets-major)" />
          <rect width="400" height="480" fill="url(#glow)" />

          {/* Diagonal avenue */}
          <line
            x1="0"
            y1="200"
            x2="400"
            y2="80"
            stroke="oklch(0.957 0.008 70 / 0.08)"
            strokeWidth="1.5"
          />

          {/* Blocks (subtle filled rectangles) */}
          {[
            [80, 100, 60, 60],
            [200, 120, 80, 40],
            [100, 220, 100, 80],
            [240, 260, 100, 60],
            [40, 380, 80, 60],
            [260, 380, 100, 80],
          ].map((r, i) => (
            <rect
              key={i}
              x={r[0]}
              y={r[1]}
              width={r[2]}
              height={r[3]}
              fill="oklch(0.957 0.008 70 / 0.02)"
              stroke="oklch(0.957 0.008 70 / 0.05)"
            />
          ))}

          {/* Route path (dashed = remaining, solid = traveled) */}
          <path
            ref={pathRef}
            d={ROUTE_D}
            fill="none"
            stroke="oklch(0.957 0.008 70 / 0.15)"
            strokeWidth="3"
            strokeDasharray="4 6"
            strokeLinecap="round"
          />
          <path
            d={ROUTE_D}
            fill="none"
            stroke="oklch(0.667 0.2 29)"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength="1"
            strokeDasharray="1"
            strokeDashoffset={1 - progress}
            style={{
              filter: "drop-shadow(0 0 10px oklch(0.667 0.2 29 / 0.6))",
            }}
          />

          {/* Restaurant pin (origin) */}
          <g transform="translate(60 400)">
            <circle r="10" fill="oklch(0.78 0.16 70)" opacity="0.2" />
            <circle r="5" fill="oklch(0.78 0.16 70)" />
            <circle r="2" fill="oklch(0.108 0.005 270)" />
          </g>

          {/* Customer pin (destination) */}
          <g transform="translate(340 80)">
            <circle r="12" fill="oklch(0.957 0.008 70 / 0.15)" />
            <circle r="7" fill="oklch(0.957 0.008 70)" />
            <circle r="3" fill="oklch(0.108 0.005 270)" />
          </g>

          {/* Rider dot */}
          {pos && (
            <g transform={`translate(${pos.x} ${pos.y})`}>
              <circle r="14" fill="oklch(0.667 0.2 29 / 0.18)">
                <animate
                  attributeName="r"
                  values="10;18;10"
                  dur="2s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="0.3;0;0.3"
                  dur="2s"
                  repeatCount="indefinite"
                />
              </circle>
              <circle r="7" fill="oklch(0.667 0.2 29)" />
              <circle r="2.5" fill="oklch(0.957 0.008 70)" />
            </g>
          )}
        </svg>
      </div>

      {/* Bottom rider card */}
      <div className="flex items-center justify-between border-t border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-sm font-medium text-foreground">
            M
          </div>
          <div className="leading-tight">
            <div className="text-sm font-medium">Marcos · Rider</div>
            <div className="text-xs text-muted-foreground font-mono">
              ★ 4.92 · H3 ring 2
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            ETA
          </div>
          <div className="font-mono text-base tabular-nums text-foreground">
            {mins}:{secs}
          </div>
        </div>
      </div>
    </div>
  );
}
