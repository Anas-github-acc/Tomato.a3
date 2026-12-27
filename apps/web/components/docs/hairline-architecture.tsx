"use client";

import { useState, type FC } from "react";

type FlowId = "all" | "dispatch" | "tracking" | "ai";

interface ArchNode {
  id: string;
  label: string;
  sub: string;
  x: number;
  y: number;
  w: number;
  h: number;
  flows: FlowId[];
  accent?: "ink" | "yellow" | "red";
  role: string;
  path: string;
  detail: string;
}

const NODES: ArchNode[] = [
  {
    id: "client",
    label: "Next.js 16 Web",
    sub: "App Router · MapLibre · VoiceOrb",
    x: 40,
    y: 44,
    w: 200,
    h: 76,
    flows: ["all", "dispatch", "tracking", "ai"],
    accent: "ink",
    role: "Frontend & Voice Edge",
    path: "apps/web/app/",
    detail:
      "Customer ordering, live deck.gl/MapLibre rider map, Fumadocs /docs, and VoiceOrb + AiMascotInput.",
  },
  {
    id: "next-voice",
    label: "Next.js Voice API",
    sub: "/api/assistant/{stt,tts}",
    x: 40,
    y: 224,
    w: 200,
    h: 74,
    flows: ["all", "ai"],
    accent: "red",
    role: "Low-Latency Deepgram Proxy",
    path: "apps/web/app/api/assistant/",
    detail:
      "Same-origin Route Handlers streaming Deepgram v1/listen (nova-2) and v2/speak (flux-yue-en).",
  },
  {
    id: "go-api",
    label: "Go Chi API",
    sub: "REST · JWT · Rate Limit · HMAC",
    x: 320,
    y: 44,
    w: 220,
    h: 76,
    flows: ["all", "dispatch", "tracking", "ai"],
    accent: "ink",
    role: "Core HTTP & SSE Server",
    path: "apps/api/internal/app/app.go",
    detail:
      "Mounts auth, orders, riders, payments webhook, support, assistant Q&A, and SSE live tracking.",
  },
  {
    id: "workers",
    label: "Dispatch Workers",
    sub: "64 goroutines · 30s offer TTL",
    x: 320,
    y: 224,
    w: 220,
    h: 74,
    flows: ["all", "dispatch"],
    accent: "yellow",
    role: "Async H3 Matcher",
    path: "apps/api/internal/dispatch/",
    detail:
      "Consumes dispatch:ready Redis Stream, ranks k-ring riders, sends offers, and retries up to 10×.",
  },
  {
    id: "postgres",
    label: "Neon Postgres",
    sub: "Orders · Users · Offers · Events",
    x: 620,
    y: 44,
    w: 200,
    h: 76,
    flows: ["all", "dispatch", "ai"],
    accent: "ink",
    role: "Source of Truth",
    path: "apps/api/migrations/",
    detail:
      "ACID order state machine, idempotency keys, webhook deduplication, and rider capacity checks.",
  },
  {
    id: "redis",
    label: "Redis + H3 Grid",
    sub: "Res 9 cells · Streams · Pub/Sub",
    x: 620,
    y: 224,
    w: 200,
    h: 74,
    flows: ["all", "dispatch", "tracking"],
    accent: "red",
    role: "Spatial Index & Event Bus",
    path: "apps/api/internal/geo/",
    detail:
      "Indexes live rider pings by H3 resolution 9 (~175m) hex cell and fans out SSE tracking events.",
  },
  {
    id: "llm",
    label: "LLM + Deepgram",
    sub: "Groq / xAI Tools · Flux TTS",
    x: 320,
    y: 364,
    w: 220,
    h: 64,
    flows: ["all", "ai"],
    accent: "yellow",
    role: "External AI & Speech",
    path: "apps/api/internal/support/",
    detail:
      "OpenAI-compatible tool loop (max 5 turns) for order support plus Deepgram STT/TTS.",
  },
];

interface ArchEdge {
  id: string;
  from: string;
  to: string;
  d: string;
  label: string;
  lx: number;
  ly: number;
  flows: FlowId[];
  dashed?: boolean;
}

const EDGES: ArchEdge[] = [
  {
    id: "client-go",
    from: "client",
    to: "go-api",
    d: "M 240 72 L 320 72",
    label: "HTTPS / JSON",
    lx: 280,
    ly: 62,
    flows: ["all", "dispatch", "ai"],
  },
  {
    id: "go-sse",
    from: "go-api",
    to: "client",
    d: "M 320 98 L 240 98",
    label: "SSE /track",
    lx: 280,
    ly: 114,
    flows: ["all", "tracking"],
    dashed: true,
  },
  {
    id: "client-voice",
    from: "client",
    to: "next-voice",
    d: "M 140 120 L 140 224",
    label: "PCM / MP3",
    lx: 148,
    ly: 174,
    flows: ["all", "ai"],
    dashed: true,
  },
  {
    id: "go-pg",
    from: "go-api",
    to: "postgres",
    d: "M 540 82 L 620 82",
    label: "pgxpool",
    lx: 580,
    ly: 71,
    flows: ["all", "dispatch", "ai"],
  },
  {
    id: "go-redis",
    from: "go-api",
    to: "redis",
    d: "M 520 120 L 640 224",
    label: "XADD / PUB",
    lx: 598,
    ly: 162,
    flows: ["all", "dispatch", "tracking"],
    dashed: true,
  },
  {
    id: "redis-workers",
    from: "redis",
    to: "workers",
    d: "M 620 261 L 540 261",
    label: "k-ring + XREAD",
    lx: 580,
    ly: 250,
    flows: ["all", "dispatch"],
    dashed: true,
  },
  {
    id: "workers-pg",
    from: "workers",
    to: "postgres",
    d: "M 455 224 L 620 105",
    label: "assign offer",
    lx: 515,
    ly: 152,
    flows: ["all", "dispatch"],
  },
  {
    id: "go-llm",
    from: "go-api",
    to: "llm",
    d: "M 390 120 L 390 364",
    label: "tool loop",
    lx: 356,
    ly: 334,
    flows: ["all", "ai"],
    dashed: true,
  },
  {
    id: "voice-llm",
    from: "next-voice",
    to: "llm",
    d: "M 240 262 L 280 262 L 280 396 L 320 396",
    label: "Deepgram v1/v2",
    lx: 245,
    ly: 382,
    flows: ["all", "ai"],
  },
];

const FLOWS: Array<{ id: FlowId; label: string }> = [
  { id: "all", label: "All Flows" },
  { id: "dispatch", label: "Order & H3 Dispatch" },
  { id: "tracking", label: "Live SSE Tracking" },
  { id: "ai", label: "AI & Voice" },
];

export const HairlineArchitecture: FC = () => {
  const [flow, setFlow] = useState<FlowId>("all");
  const [selectedId, setSelectedId] = useState<string>("go-api");

  const selected = NODES.find((n) => n.id === selectedId) ?? NODES[2];

  return (
    <figure className="not-prose my-6 overflow-hidden rounded-sm border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          <span className="live-dot" aria-hidden="true" />
          <span>System Architecture · Hairline</span>
        </div>

        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter architecture flow">
          {FLOWS.map((f) => {
            const active = flow === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFlow(f.id)}
                className={`cursor-pointer rounded-sm border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-transparent text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-hairline relative overflow-x-auto px-3 py-4">
        <svg
          viewBox="0 0 860 460"
          className="mx-auto block h-auto w-full min-w-[640px]"
          role="img"
          aria-label="Tomato Live interactive hairline architecture diagram"
        >
          <defs>
            <marker
              id="hl-arrow"
              viewBox="0 0 8 8"
              refX="6.5"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 7 4 L 0 7 z" fill="var(--hl-ink)" />
            </marker>
            <marker
              id="hl-arrow-muted"
              viewBox="0 0 8 8"
              refX="6.5"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 7 4 L 0 7 z" fill="var(--hl-border)" />
            </marker>
          </defs>

          {/* Outer hairline frame ticks */}
          <path d="M 16 16 H 32 M 16 16 V 32" stroke="var(--hl-ink)" strokeWidth="1" fill="none" opacity="0.35" />
          <path d="M 844 16 H 828 M 844 16 V 32" stroke="var(--hl-ink)" strokeWidth="1" fill="none" opacity="0.35" />
          <path d="M 16 444 H 32 M 16 444 V 428" stroke="var(--hl-ink)" strokeWidth="1" fill="none" opacity="0.35" />
          <path d="M 844 444 H 828 M 844 444 V 428" stroke="var(--hl-ink)" strokeWidth="1" fill="none" opacity="0.35" />

          {/* Edges */}
          {EDGES.map((edge) => {
            const active = edge.flows.includes(flow);
            return (
              <g key={edge.id} opacity={active ? 1 : 0.2} className="transition-opacity duration-200">
                <path
                  d={edge.d}
                  fill="none"
                  stroke={active ? "var(--hl-ink)" : "var(--hl-border)"}
                  strokeWidth={active ? 1.15 : 1}
                  strokeDasharray={edge.dashed ? "4 4" : undefined}
                  markerEnd={active ? "url(#hl-arrow)" : "url(#hl-arrow-muted)"}
                />
                <text
                  x={edge.lx}
                  y={edge.ly}
                  textAnchor="middle"
                  fill="var(--hl-muted)"
                  className="font-mono text-[10px]"
                >
                  {edge.label}
                </text>
              </g>
            );
          })}

          {/* Nodes */}
          {NODES.map((node) => {
            const active = node.flows.includes(flow);
            const isSelected = selectedId === node.id;
            const dotColor =
              node.accent === "red"
                ? "var(--hl-red)"
                : node.accent === "yellow"
                  ? "var(--hl-amber)"
                  : "var(--hl-ink)";
            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                opacity={active ? 1 : 0.25}
                className="cursor-pointer transition-opacity duration-200"
              >
                {/* Hairline offset shadow plate */}
                <rect
                  x={node.x + 4}
                  y={node.y + 4}
                  width={node.w}
                  height={node.h}
                  rx={6}
                  fill={isSelected ? "var(--hl-shadow-active)" : "var(--hl-shadow)"}
                  stroke="var(--hl-crease)"
                  strokeWidth="1"
                />
                {/* Main hairline node plate */}
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  rx={6}
                  fill="var(--hl-surface)"
                  stroke={isSelected ? "var(--hl-ink)" : "var(--hl-border)"}
                  strokeWidth={isSelected ? 1.5 : 1}
                />
                {/* Inner crease line */}
                <line
                  x1={node.x + 12}
                  y1={node.y + 30}
                  x2={node.x + node.w - 12}
                  y2={node.y + 30}
                  stroke="var(--hl-crease)"
                  strokeWidth="1"
                />
                <circle cx={node.x + 16} cy={node.y + 17} r={3.5} fill={dotColor} />
                <text
                  x={node.x + 26}
                  y={node.y + 21}
                  fill="var(--hl-ink)"
                  className="font-sans text-[13px] font-semibold"
                >
                  {node.label}
                </text>
                <text
                  x={node.x + 12}
                  y={node.y + 52}
                  fill="var(--hl-muted)"
                  className="font-mono text-[10.5px]"
                >
                  {node.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected node inspection strip */}
      <div className="flex flex-col gap-1 border-t border-border bg-muted/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-foreground">{selected.label}</span>
            <span className="rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              {selected.role}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{selected.detail}</p>
        </div>
        <code className="shrink-0 self-start rounded-sm border border-border bg-background px-2 py-1 font-mono text-[11px] text-foreground sm:self-center">
          {selected.path}
        </code>
      </div>
    </figure>
  );
};

export const OrderStateMachine: FC = () => {
  const states = [
    { name: "PLACED", x: 30, y: 54 },
    { name: "ACCEPTED", x: 200, y: 54 },
    { name: "READY", x: 370, y: 54 },
    { name: "PICKED_UP", x: 540, y: 54 },
    { name: "DELIVERED", x: 710, y: 54 },
  ];

  return (
    <figure className="not-prose my-6 overflow-hidden rounded-sm border border-border bg-card">
      <div className="border-b border-border px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        Order State Machine · Hairline
      </div>
      <div className="bg-hairline-dense overflow-x-auto px-3 py-5">
        <svg
          viewBox="0 0 850 185"
          className="mx-auto block h-auto w-full min-w-[620px]"
          role="img"
          aria-label="Tomato Live order lifecycle state machine"
        >
          <defs>
            <marker id="sm-arrow" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 7 4 L 0 7 z" fill="var(--hl-ink)" />
            </marker>
            <marker id="sm-arrow-red" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 7 4 L 0 7 z" fill="var(--hl-red)" />
            </marker>
          </defs>

          {/* Forward transitions */}
          {[
            { x1: 150, x2: 200, label: "restaurant" },
            { x1: 320, x2: 370, label: "restaurant" },
            { x1: 490, x2: 540, label: "rider" },
            { x1: 660, x2: 710, label: "rider" },
          ].map((t, i) => (
            <g key={i}>
              <line x1={t.x1} y1={74} x2={t.x2} y2={74} stroke="var(--hl-ink)" strokeWidth="1.15" markerEnd="url(#sm-arrow)" />
              <text
                x={(t.x1 + t.x2) / 2}
                y={65}
                textAnchor="middle"
                fill="var(--hl-muted)"
                className="font-mono text-[9.5px]"
              >
                {t.label}
              </text>
            </g>
          ))}

          {/* Cancel arcs */}
          <path
            d="M 90 94 V 142 H 200"
            fill="none"
            stroke="var(--hl-red)"
            strokeWidth="1"
            strokeDasharray="4 3"
            markerEnd="url(#sm-arrow-red)"
          />
          <path
            d="M 260 94 V 142 H 200"
            fill="none"
            stroke="var(--hl-red)"
            strokeWidth="1"
            strokeDasharray="4 3"
          />
          <text x={112} y={136} fill="var(--hl-red)" className="font-mono text-[9.5px]">
            customer / restaurant
          </text>

          {states.map((s, idx) => (
            <g key={s.name}>
              <rect
                x={s.x}
                y={s.y}
                width={120}
                height={40}
                rx={5}
                fill={idx === 4 ? "var(--hl-shadow-active)" : "var(--hl-surface)"}
                stroke="var(--hl-ink)"
                strokeWidth="1.1"
              />
              <text
                x={s.x + 60}
                y={s.y + 24}
                textAnchor="middle"
                fill="var(--hl-ink)"
                className="font-mono text-[11px] font-semibold"
              >
                {s.name}
              </text>
            </g>
          ))}

          {/* CANCELLED box */}
          <rect
            x={205}
            y={126}
            width={120}
            height={34}
            rx={5}
            fill="var(--hl-surface)"
            stroke="var(--hl-red)"
            strokeWidth="1"
            strokeDasharray="4 2"
          />
          <text x={265} y={147} textAnchor="middle" fill="var(--hl-red)" className="font-mono text-[11px] font-semibold">
            CANCELLED
          </text>
        </svg>
      </div>
    </figure>
  );
};
