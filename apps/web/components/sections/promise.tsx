import Link from "next/link";

const PROMISES = [
  "Sub-second dispatch under any load.",
  "Riders never lose GPS lock.",
  "Zero-ops, zero-pager.",
];

export function Promise() {
  return (
    <section id="pricing" className="scroll-mt-14 px-6 py-32 lg:px-28">
      <div className="mx-auto max-w-3xl rounded-xl border border-border p-14 text-center">
        <h2 className="font-display text-5xl sm:text-6xl">Three promises.</h2>
        <ul className="mt-8 space-y-3 text-muted-foreground">
          {PROMISES.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link
            href="/signup"
            className="rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
          >
            Start free
          </Link>
          <Link
            href="#"
            className="rounded-md border border-border px-5 py-3 text-sm font-medium transition-colors hover:bg-muted"
          >
            Book a demo
          </Link>
        </div>
      </div>
    </section>
  );
}
