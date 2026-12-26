const METRICS = [
  ["50K", "orders dispatched daily"],
  ["238MS", "p99 route latency"],
  ["12", "cities live"],
];

export function MetricRow() {
  return (
    <section className="border-y border-border">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-32 text-center sm:grid-cols-3 lg:px-28">
        {METRICS.map(([value, label]) => (
          <div key={label}>
            <div className="font-display text-7xl">{value}</div>
            <div className="mt-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
