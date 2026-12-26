export function Stats() {
  const items = [
    { value: "50,000", unit: "orders / day", note: "sustained target" },
    { value: "240", unit: "ms · p99 dispatch", note: "Redis Streams + H3" },
    { value: "<1s", unit: "tracking latency", note: "Server-Sent Events" },
    { value: "99.9%", unit: "payment idempotency", note: "signed webhook gate" },
  ];
  return (
    <section className="relative border-b border-border bg-background">
      <div className="pointer-events-none absolute inset-0 bg-hairline-dense opacity-30" />
      <div className="relative mx-auto max-w-7xl px-6 py-16 md:py-20">
        <div className="mb-8 flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          <span className="live-dot" />
          <span>Built to measure, not to brag</span>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-10 border-t border-border pt-10 md:grid-cols-4">
          {items.map((i) => (
            <div key={i.unit}>
              <dt className="font-display text-4xl tabular-nums text-foreground md:text-5xl">
                {i.value}
              </dt>
              <dd className="mt-2 text-xs text-muted-foreground">
                <span className="font-mono">{i.unit}</span>
                <span className="mt-1 block text-[11px] text-muted-foreground/70">
                  {i.note}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
