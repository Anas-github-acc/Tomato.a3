const STROKE = "oklch(0.957 0.008 70 / 0.5)";
const STROKE_DIM = "oklch(0.957 0.008 70 / 0.22)";
const ACCENT = "oklch(0.667 0.2 29)";

export function Features() {
  return (
    <section
      id="product"
      className="relative border-b border-border bg-background"
    >
      <div className="mx-auto max-w-7xl px-6 py-24 lg:py-32">
        <div className="mb-14 flex items-end justify-between gap-6">
          <div>
            <div className="mb-3 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              The hard parts, solved
            </div>
            <h2 className="font-display text-4xl text-foreground sm:text-5xl md:text-6xl">
              Three things most <br />
              apps <span className="italic text-primary">fake</span>.
            </h2>
          </div>
          <p className="hidden max-w-xs text-sm text-muted-foreground md:block">
            Every claim below maps to a real endpoint and a real Go package.
            Open the API docs to see the shape.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <FeatureCard
            tag="orders"
            title="Idempotent by key"
            body="Retries never double-charge. The same Idempotency-Key always returns the same order — enforced at placement, not at the client."
            endpoint="POST /api/orders"
          >
            <DiagramIdempotency />
          </FeatureCard>

          <FeatureCard
            tag="tracking"
            title="Tracking is a stream"
            body="Server-Sent Events push every status and GPS tick the instant it lands. No polling, no stale UI, no 'Refresh' button."
            endpoint="GET /api/orders/{id}/track"
          >
            <DiagramSse />
          </FeatureCard>

          <FeatureCard
            tag="support"
            title="AI grounded in your data"
            body="Support answers come from signed tool calls into orders, riders, and payments — not a general-purpose LLM guessing from training data."
            endpoint="POST /api/support/ask"
          >
            <DiagramTools />
          </FeatureCard>
        </div>
      </div>
    </section>
  );
}

function FeatureCard({
  tag,
  title,
  body,
  endpoint,
  children,
}: {
  tag: string;
  title: string;
  body: string;
  endpoint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-border bg-card/40 p-6 transition hover:border-border-strong/60 hover:bg-card/60">
      <div className="pointer-events-none absolute inset-0 bg-hairline opacity-50" />

      <div className="relative">
        <div className="mb-5 flex h-36 items-center justify-center overflow-hidden rounded-lg border border-border bg-background/40">
          {children}
        </div>

        <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          {tag}
        </div>
        <h3 className="mb-2 text-lg font-medium text-foreground">{title}</h3>
        <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
          {body}
        </p>
        <div className="font-mono text-[11px] text-muted-foreground transition group-hover:text-primary">
          {endpoint}
        </div>
      </div>
    </div>
  );
}

/* ---- Diagram 1: Idempotency ----
   Two request pills on the left arrow into a single key diamond,
   which points to one receipt pill on the right. The duplicate
   request has a dashed line (silently deduplicated). */
function DiagramIdempotency() {
  return (
    <svg viewBox="0 0 320 120" className="h-full w-full">
      {/* Request 1 */}
      <g>
        <rect
          x="14"
          y="22"
          width="78"
          height="24"
          rx="12"
          fill="none"
          stroke={STROKE}
        />
        <text
          x="53"
          y="38"
          fontSize="9"
          fontFamily="var(--font-mono)"
          fill={STROKE}
          textAnchor="middle"
        >
          POST /orders
        </text>
        <path
          d="M 92 34 L 148 60"
          fill="none"
          stroke={STROKE}
          strokeLinecap="round"
        />
      </g>
      {/* Request 2 (duplicate) */}
      <g>
        <rect
          x="14"
          y="74"
          width="78"
          height="24"
          rx="12"
          fill="none"
          stroke={STROKE_DIM}
          strokeDasharray="3 3"
        />
        <text
          x="53"
          y="90"
          fontSize="9"
          fontFamily="var(--font-mono)"
          fill={STROKE_DIM}
          textAnchor="middle"
        >
          retry · same key
        </text>
        <path
          d="M 92 86 L 148 60"
          fill="none"
          stroke={STROKE_DIM}
          strokeLinecap="round"
          strokeDasharray="3 3"
        />
      </g>
      {/* Key diamond */}
      <g transform="translate(160 60)">
        <path
          d="M 0 -16 L 16 0 L 0 16 L -16 0 Z"
          fill="none"
          stroke={ACCENT}
        />
        <text
          y="3"
          fontSize="8"
          fontFamily="var(--font-mono)"
          fill={ACCENT}
          textAnchor="middle"
        >
          key
        </text>
      </g>
      {/* Arrow to result */}
      <path
        d="M 180 60 L 234 60"
        fill="none"
        stroke={STROKE}
        strokeLinecap="round"
      />
      <path
        d="M 228 56 L 234 60 L 228 64"
        fill="none"
        stroke={STROKE}
        strokeLinecap="round"
      />
      {/* Single result */}
      <g>
        <rect
          x="238"
          y="48"
          width="70"
          height="24"
          rx="12"
          fill="none"
          stroke={STROKE}
        />
        <text
          x="273"
          y="64"
          fontSize="9"
          fontFamily="var(--font-mono)"
          fill={STROKE}
          textAnchor="middle"
        >
          1 order
        </text>
      </g>
    </svg>
  );
}

/* ---- Diagram 2: SSE pipe ----
   Server on left streams animated dots along a pipe to a phone on right.
   Beneath, tick marks labeled with status. */
function DiagramSse() {
  return (
    <svg viewBox="0 0 320 120" className="h-full w-full">
      {/* Server block */}
      <g transform="translate(20 46)">
        <rect
          x="0"
          y="0"
          width="40"
          height="28"
          rx="4"
          fill="none"
          stroke={STROKE}
        />
        <line x1="0" y1="10" x2="40" y2="10" stroke={STROKE_DIM} />
        <line x1="0" y1="18" x2="40" y2="18" stroke={STROKE_DIM} />
        <circle cx="34" cy="5" r="1.5" fill={ACCENT} />
        <text
          x="20"
          y="46"
          fontSize="8"
          fontFamily="var(--font-mono)"
          fill={STROKE_DIM}
          textAnchor="middle"
        >
          api
        </text>
      </g>
      {/* Pipe */}
      <line x1="66" y1="60" x2="258" y2="60" stroke={STROKE} />
      {/* Moving dots */}
      {[0, 1, 2].map((i) => (
        <circle key={i} cx="66" cy="60" r="3" fill={ACCENT}>
          <animate
            attributeName="cx"
            from="66"
            to="258"
            dur="2.4s"
            begin={`${i * 0.8}s`}
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0;1;1;0"
            dur="2.4s"
            begin={`${i * 0.8}s`}
            repeatCount="indefinite"
          />
        </circle>
      ))}
      {/* Phone */}
      <g transform="translate(260 42)">
        <rect
          x="0"
          y="0"
          width="22"
          height="36"
          rx="4"
          fill="none"
          stroke={STROKE}
        />
        <line x1="0" y1="30" x2="22" y2="30" stroke={STROKE_DIM} />
        <circle cx="11" cy="33" r="1.5" fill={STROKE_DIM} />
        <text
          x="11"
          y="56"
          fontSize="8"
          fontFamily="var(--font-mono)"
          fill={STROKE_DIM}
          textAnchor="middle"
        >
          ui
        </text>
      </g>
      {/* Status ticks */}
      {[
        [80, "prep"],
        [140, "pickup"],
        [200, "moving"],
        [250, "arrive"],
      ].map(([x, label], i) => (
        <g key={i}>
          <line
            x1={x as number}
            y1="78"
            x2={x as number}
            y2="86"
            stroke={STROKE_DIM}
          />
          <text
            x={x as number}
            y="100"
            fontSize="8"
            fontFamily="var(--font-mono)"
            fill={STROKE_DIM}
            textAnchor="middle"
          >
            {label}
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ---- Diagram 3: Tool-grounded AI ----
   LLM circle in center, three tool nodes (orders, riders, payments) as hex outlines around it,
   connected by hairline lines. */
function DiagramTools() {
  const nodes: [number, number, string][] = [
    [50, 24, "orders"],
    [270, 24, "riders"],
    [160, 100, "payments"],
  ];
  return (
    <svg viewBox="0 0 320 120" className="h-full w-full">
      {/* Connection lines first (below nodes) */}
      {nodes.map(([x, y], i) => (
        <line
          key={i}
          x1="160"
          y1="60"
          x2={x}
          y2={y}
          stroke={STROKE_DIM}
        />
      ))}

      {/* Center LLM */}
      <g transform="translate(160 60)">
        <circle r="20" fill="none" stroke={ACCENT} />
        <circle r="14" fill="none" stroke={ACCENT} opacity="0.4" />
        <text
          y="3"
          fontSize="9"
          fontFamily="var(--font-mono)"
          fill={ACCENT}
          textAnchor="middle"
        >
          ask
        </text>
      </g>

      {/* Tool nodes */}
      {nodes.map(([x, y, label], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          {/* Hexagon */}
          <path
            d="M -14 0 L -7 -12 L 7 -12 L 14 0 L 7 12 L -7 12 Z"
            fill="none"
            stroke={STROKE}
          />
          <text
            y="3"
            fontSize="8"
            fontFamily="var(--font-mono)"
            fill={STROKE}
            textAnchor="middle"
          >
            {label}
          </text>
        </g>
      ))}

      {/* Pulsing dot along one line (data traveling) */}
      <circle r="2.5" fill={ACCENT}>
        <animateMotion dur="2s" repeatCount="indefinite">
          <mpath href="#motionPath" />
        </animateMotion>
      </circle>
      <path
        id="motionPath"
        d="M 50 24 Q 105 42 160 60"
        fill="none"
        stroke="transparent"
      />
    </svg>
  );
}
