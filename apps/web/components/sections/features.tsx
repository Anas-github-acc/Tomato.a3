import Link from "next/link";

const BLOCKS = [
  {
    title: "Dispatch in milliseconds",
    body: "Every new order is matched against nearby riders the moment it lands. Restaurants, hub and riders stay in one graph, so assignment never waits on a batch job.",
    Mock: RoutingMock,
  },
  {
    title: "Live tracking that doesn't drop",
    body: "Status changes and GPS ticks stream to the customer over Server-Sent Events. If a connection blips, the client reconnects and picks up where it left off.",
    Mock: PhoneMock,
  },
  {
    title: "Riders stay in flow",
    body: "Offers arrive one at a time with pickup, drop and payout on a single card. Riders accept with one tap and get straight back on the road.",
    Mock: OffersMock,
  },
  {
    title: "Operations without the console",
    body: "Every order, rider and payout is a row you can query. Webhooks tell your own tools what happened, so nobody has to babysit a dashboard.",
    Mock: LedgerMock,
  },
];

export function Features() {
  return (
    <section id="platform" className="scroll-mt-14">
      <div className="mx-auto max-w-7xl px-6 lg:px-28">
        {BLOCKS.map(({ title, body, Mock }, i) => (
          <div key={title} className="grid items-center gap-12 py-24 md:grid-cols-2 lg:gap-20">
            <div className={i % 2 ? "md:order-2" : undefined}>
              <div className="mb-8 font-mono text-5xl text-muted-foreground">0{i + 1}</div>
              <h2 className="font-display text-4xl sm:text-5xl">{title}</h2>
              <p className="mt-5 max-w-md leading-relaxed text-muted-foreground">{body}</p>
              <Link
                href="/docs"
                className="mt-6 inline-block text-sm font-medium underline decoration-accent underline-offset-4"
              >
                See docs →
              </Link>
            </div>
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-border bg-card p-8">
              <Mock />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function RoutingMock() {
  const ys = [40, 120, 200];
  return (
    <svg viewBox="0 0 320 240" fill="none" stroke="currentColor" strokeWidth={1} className="h-full w-full" aria-hidden>
      {ys.map((y) => (
        <g key={y}>
          <path d={`M46 ${y}Q110 ${y} 148 120M172 120Q210 ${y} 274 ${y}`} strokeOpacity={0.3} />
          <circle cx="40" cy={y} r="6" />
          <circle cx="280" cy={y} r="6" />
        </g>
      ))}
      <circle cx="160" cy="120" r="12" />
      <circle cx="160" cy="120" r="3" className="fill-accent stroke-none" />
    </svg>
  );
}

function PhoneMock() {
  return (
    <svg viewBox="0 0 160 240" fill="none" stroke="currentColor" strokeWidth={1} className="h-full w-full" aria-hidden>
      <rect x="24" y="4" width="112" height="232" rx="18" />
      <path d="M66 14h28" />
      <rect x="34" y="26" width="92" height="150" rx="6" strokeOpacity={0.5} />
      <path d="M34 66h92M34 118h92M62 26v150M100 26v150" strokeOpacity={0.15} />
      <path d="M48 158V118h38V66h26V44" strokeDasharray="3 4" />
      <circle cx="48" cy="158" r="4" />
      <circle cx="112" cy="44" r="4" />
      <circle cx="86" cy="92" r="6" className="fill-accent stroke-none" />
      <path d="M36 192h60M36 204h40M36 218h88" strokeOpacity={0.4} />
    </svg>
  );
}

function OffersMock() {
  return (
    <div className="relative h-44 w-52">
      {["-rotate-12 -translate-x-8", "rotate-12 translate-x-8", ""].map((pose, i) => (
        <div key={i} className={`absolute inset-0 rounded-lg border border-border bg-background p-4 ${pose}`}>
          <div className="flex justify-between font-mono text-[10px] text-muted-foreground">
            <span>NEW OFFER</span>
            <span>2.4 km</span>
          </div>
          <div className="font-display mt-3 text-3xl">₹84</div>
          <div className="mt-3 h-px w-full bg-border" />
          <div className="mt-3 h-1.5 w-3/4 rounded bg-muted" />
          <div className="mt-2 h-1.5 w-1/2 rounded bg-muted" />
          <div className="mt-4 h-6 rounded border border-foreground" />
        </div>
      ))}
    </div>
  );
}

function LedgerMock() {
  const rows = [
    ["#4821", "picked up", "12:04"],
    ["#4822", "assigned", "12:04"],
    ["#4823", "delivered", "12:05"],
    ["#4824", "on the way", "12:05"],
    ["#4825", "placed", "12:06"],
  ];
  return (
    <table className="w-full font-mono text-xs">
      <thead className="text-left text-muted-foreground">
        <tr className="border-b border-foreground">
          <th className="py-2 font-normal">order</th>
          <th className="font-normal">status</th>
          <th className="text-right font-normal">time</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([id, status, time]) => (
          <tr key={id} className="border-b border-border">
            <td className="py-2.5">{id}</td>
            <td>{status}</td>
            <td className="text-right text-muted-foreground">{time}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
