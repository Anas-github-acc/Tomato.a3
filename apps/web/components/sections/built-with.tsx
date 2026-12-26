const STACK = ["Next.js", "PostgreSQL", "Redis", "MapLibre", "Go", "AWS"];

export function BuiltWith() {
  return (
    <section className="border-y border-border py-10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-6 text-sm text-muted-foreground lg:px-28">
        <span className="text-[11px] uppercase tracking-[0.2em]">Built on</span>
        {STACK.map((s) => (
          <span key={s} className="font-mono">
            {s}
          </span>
        ))}
      </div>
    </section>
  );
}
