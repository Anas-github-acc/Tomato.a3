import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function CtaFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-border bg-background">
      {/* Architecture hairline backdrop */}
      <div className="pointer-events-none absolute inset-0 opacity-50">
        <ArchitectureBackdrop />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-background/60 to-background" />

      <div className="relative mx-auto max-w-7xl px-6 py-28 lg:py-36">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/40 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <span className="live-dot" />
            <span className="font-mono tracking-tight">
              one Go binary · zero config to start
            </span>
          </div>
          <h2 className="font-display text-5xl text-foreground sm:text-6xl md:text-7xl">
            Ready to <span className="italic text-primary">dispatch</span>?
          </h2>
          <p className="mt-6 text-base text-muted-foreground sm:text-lg">
            Spin up the backend with one Docker Compose, point Vercel at this
            repo, and watch an order move across a city in real time.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/order/demo"
              className="group inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground shadow-[0_0_30px_oklch(0.667_0.2_29/0.35)] transition hover:bg-primary/90"
            >
              Start a demo order
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="https://github.com/Anas-github-acc/Tomato.a3"
              className="inline-flex items-center gap-2 rounded-lg border border-border-strong/60 bg-card/30 px-5 py-3 text-sm font-medium text-foreground transition hover:bg-card/60"
            >
              Open the repo
            </Link>
          </div>
        </div>

        <div className="relative mx-auto mt-28 flex max-w-5xl flex-wrap items-center justify-between gap-6 border-t border-border pt-10 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span
              className="block h-2 w-2 rounded-full bg-primary"
              aria-hidden
            />
            <span className="font-mono">Tomato Live · v0</span>
          </div>
          <div className="flex items-center gap-6 font-mono">
            <Link href="/docs" className="hover:text-foreground transition">
              API
            </Link>
            <Link href="#product" className="hover:text-foreground transition">
              Product
            </Link>
            <Link href="/rider" className="hover:text-foreground transition">
              Riders
            </Link>
            <Link
              href="https://github.com/Anas-github-acc/Tomato.a3"
              className="hover:text-foreground transition"
            >
              GitHub
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* Hairline architecture backdrop — a horizontal flow of nodes connected by thin lines.
   customer -> api -> dispatch -> redis -> rider -> back to customer (dashed). */
function ArchitectureBackdrop() {
  const STROKE = "oklch(0.957 0.008 70 / 0.18)";
  const STROKE_DIM = "oklch(0.957 0.008 70 / 0.08)";
  const ACCENT = "oklch(0.667 0.2 29 / 0.6)";

  const nodes = [
    { x: 100, label: "customer" },
    { x: 280, label: "api" },
    { x: 460, label: "dispatch" },
    { x: 640, label: "redis" },
    { x: 820, label: "rider" },
  ];

  return (
    <svg
      viewBox="0 0 920 300"
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full"
    >
      {/* Forward solid line */}
      <line
        x1="100"
        y1="150"
        x2="820"
        y2="150"
        stroke={STROKE}
        strokeWidth="1"
      />
      {/* Return dashed line (SSE updates back to customer) */}
      <path
        d="M 820 160 Q 460 240 100 160"
        fill="none"
        stroke={STROKE_DIM}
        strokeDasharray="4 6"
      />

      {/* Nodes */}
      {nodes.map((n, i) => (
        <g key={n.label} transform={`translate(${n.x} 150)`}>
          <circle r="22" fill="oklch(0.108 0.005 270)" stroke={STROKE} />
          <text
            y="3"
            fontSize="10"
            fontFamily="var(--font-mono)"
            fill={STROKE}
            textAnchor="middle"
          >
            {n.label}
          </text>

          {/* Pulse dot moving to next node */}
          {i < nodes.length - 1 && (
            <circle r="3" fill={ACCENT} cx="0" cy="0">
              <animate
                attributeName="cx"
                from="22"
                to={nodes[i + 1].x - n.x - 22}
                dur="3.5s"
                begin={`${i * 0.7}s`}
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                values="0;1;1;0"
                dur="3.5s"
                begin={`${i * 0.7}s`}
                repeatCount="indefinite"
              />
            </circle>
          )}
        </g>
      ))}

      {/* Tiny labels under return path */}
      <text
        x="460"
        y="260"
        fontSize="9"
        fontFamily="var(--font-mono)"
        fill={STROKE_DIM}
        textAnchor="middle"
      >
        SSE · live tracking
      </text>
    </svg>
  );
}
