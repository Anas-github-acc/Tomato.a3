import { Cell, Grid } from "@/components/layout/grid";
import { REPORT_URL } from "@/lib/github";

interface Metric { k: string; v: string; sub?: string }
interface Run { label: string; headline: string; desc: string; metrics: Metric[] }

const RUNS: Run[] = [
  {
    label: "1x rubric",
    headline: "Target load",
    desc: "300 orders, 100 riders, 2 min burst + 90 s grace.",
    metrics: [
      { k: "Delivered", v: "274 / 300", sub: "91%" },
      { k: "Avg time to assign", v: "18.6 s" },
      { k: "Avg delivery", v: "116 s" },
      { k: "Double-assignments", v: "0" },
      { k: "Over-capacity riders", v: "0" },
    ],
  },
  {
    label: "2x rubric",
    headline: "Stress load",
    desc: "600 orders, 200 riders, same window. Backlog, not failures.",
    metrics: [
      { k: "Delivered", v: "356 / 600", sub: "59%" },
      { k: "Avg time to assign", v: "37.1 s" },
      { k: "Avg delivery", v: "135 s" },
      { k: "Double-assignments", v: "0" },
      { k: "Over-capacity riders", v: "0" },
    ],
  },
];

export function SimRuns() {
  return (
    <Grid id="benchmarks" cols={1} className="border-t border-light-grey bg-cream">
      <Cell className="px-6 py-20 md:px-10 lg:px-16">
        <div className="mx-auto max-w-[1180px]">
          <header className="mb-14 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-mono-eyebrow text-gray-700">Benchmarks</p>
              <h2 className="mt-3 max-w-[760px] text-[32px] leading-[1.1] font-bold tracking-[-0.02em] text-ink md:text-[40px]">
                Live-fire runs against the deployed backend.
              </h2>
              <p className="mt-4 max-w-[640px] text-[15px] leading-[1.6] text-gray-700">
                The simulator drives the production API at <code className="rounded-sm border border-light-grey bg-white/40 px-1.5 py-0.5 font-mono text-[13px] text-ink">tomato-api.anasahamad.tech</code> with synthetic customers, restaurants, and riders. The numbers below come from the exit log of two reproducible runs; read the <a href={REPORT_URL} target="_blank" rel="noreferrer" className="border-b border-ink text-ink hover:border-transparent">test report</a> for the raw output.
              </p>
            </div>
            <div className="hidden shrink-0 border-l border-light-grey pl-6 md:block">
              <dl className="font-mono text-xs leading-relaxed text-gray-700">
                <dt>region</dt>
                <dd className="text-ink">ap-south-1</dd>
                <dt className="mt-3">runtime</dt>
                <dd className="text-ink">ECS Fargate · arm64</dd>
                <dt className="mt-3">state</dt>
                <dd className="text-ink">Neon · Redis · H3</dd>
              </dl>
            </div>
          </header>

          <div className="grid gap-px overflow-hidden rounded-sm border border-light-grey bg-light-grey md:grid-cols-2">
            {RUNS.map((run) => (
              <article key={run.label} className="bg-cream">
                <div className="flex items-baseline justify-between border-b border-dashed border-light-grey px-6 py-5 md:px-8 md:py-6">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-gray-600">
                      {run.label}
                    </p>
                    <h3 className="mt-1 text-[22px] font-bold tracking-tight text-ink">
                      {run.headline}
                    </h3>
                  </div>
                  <span className="hidden font-mono text-[11px] text-gray-600 md:block">
                    passed
                  </span>
                </div>
                <p className="px-6 pt-5 pb-1 text-[14px] leading-[1.55] text-gray-700 md:px-8">
                  {run.desc}
                </p>
                <dl className="divide-y divide-dashed divide-light-grey px-6 py-5 md:px-8">
                  {run.metrics.map((m) => (
                    <div
                      key={m.k}
                      className="flex items-baseline justify-between gap-4 py-3"
                    >
                      <dt className="text-[14px] text-gray-700">{m.k}</dt>
                      <dd className="flex items-baseline gap-2 text-right">
                        <span className="font-mono text-[18px] font-semibold tabular-nums tracking-tight text-ink">
                          {m.v}
                        </span>
                        {m.sub && (
                          <span className="font-mono text-[12px] text-gray-500">
                            {m.sub}
                          </span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>

          <p className="mt-6 text-[13px] leading-relaxed text-gray-600">
            Zero invariant violations across 900 orders. The 59% delivery rate at 2x load is a drain-window artifact &mdash; all 600 orders are placed in the first 65 seconds and the test cuts off at 3 min 30 s; nothing failed, the queue didn&rsquo;t finish draining. See the <a href={REPORT_URL} target="_blank" rel="noreferrer" className="border-b border-ink text-ink hover:border-transparent">report</a>.
          </p>
        </div>
      </Cell>
    </Grid>
  );
}
