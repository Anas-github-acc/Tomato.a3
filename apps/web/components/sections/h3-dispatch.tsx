import { Cell, Grid } from "@/components/layout/grid";

export function H3Dispatch() {
  return (
    <Grid id="dispatch" cols={1} className="border-t border-light-grey bg-cream">
      <Cell className="px-6 py-20 md:px-10 lg:px-16">
        <div className="mx-auto grid max-w-[1180px] gap-12 md:grid-cols-[1.1fr_1fr]">
          <div className="min-w-0">
            <p className="text-mono-eyebrow text-gray-700">How we hit those numbers</p>
            <h2 className="mt-3 text-[32px] leading-[1.1] font-bold tracking-[-0.02em] text-ink md:text-[40px]">
              Where the 18.6 s comes from: H3, not a fleet scan.
            </h2>
            <div className="mt-5 space-y-4 text-[15px] leading-[1.65] text-gray-700">
              <p>
                The slow way is to scan every online rider for the one closest to the pickup. That&rsquo;s a geometry comparison on a table that grows with your fleet, and it runs on every order.
              </p>
              <p>
                Instead, we snap every rider location to an <strong className="text-ink">H3 cell</strong>, Uber&rsquo;s hexagonal grid, and key them in Redis by cell id. A pickup computes its own cell, takes the rings around it (<strong className="text-ink">k=1</strong>, <strong className="text-ink">k=2</strong>, <strong className="text-ink">k=3</strong> and outward) until they cover the search radius, and reads only those cells in one pipelined round trip.
              </p>
              <p>
                Offline, full and out-of-range riders are dropped, and the order is offered to the best of what&rsquo;s left, nearest first. Postgres runs no geometry query and never scans the fleet; it is only asked for the capacity of riders found in those cells. That&rsquo;s the trick behind the numbers above.
              </p>
            </div>

            <figure className="mt-8 w-full rounded-sm border border-dashed border-light-grey bg-transparent p-5 font-mono text-[13px] tabular-nums">
              <figcaption className="text-mono-eyebrow mb-4 text-gray-600">Fleet of 10 000 riders · 3 km dispatch radius</figcaption>
              <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-4 text-ink">
                <div />
                <div className="text-mono-eyebrow text-gray-600">reads</div>
                <div className="text-mono-eyebrow text-gray-600">compared</div>

                <div className="text-gray-700">Naive · scan the fleet</div>
                <div className="font-semibold">10 000 rows</div>
                <div className="font-semibold">10 000</div>

                <div className="text-gray-700">H3 · k-ring disk</div>
                <div className="font-semibold">~550 cells</div>
                <div className="font-semibold">~100</div>
              </div>
              <div className="mt-5 flex items-baseline justify-between border-t border-dashed border-light-grey pt-4">
                <span className="text-mono-eyebrow text-gray-600">candidates to rank</span>
                <span className="text-[22px] font-semibold text-ink">
                  ~100×<span className="ml-2 text-[13px] font-normal text-gray-600">smaller</span>
                </span>
              </div>
              <p className="mt-3 text-[11px] text-gray-500">Cell reads land in one pipelined Redis round-trip. Candidate count scales with rider density; reduction reported for a mid-density city.</p>
            </figure>

            <a href="#engine" className="mt-8 inline-block border-b border-ink font-mono text-[13px] text-ink hover:border-transparent">
              Read the dispatch loop →
            </a>
          </div>

          <div className="min-w-0 self-center">
            <div className="overflow-visible rounded-sm border border-dashed border-light-grey bg-cream p-2">
              <iframe
                src="/h3-dispatch.html?theme=light"
                title="H3 nearest-rider dispatch"
                loading="lazy"
                className="block h-[640px] w-full border-0 md:h-[680px]"
              />
            </div>
            <p className="mt-3 font-mono text-[11px] text-gray-600">slider: k-ring reach · hover a rider · play loops the tour</p>
          </div>
        </div>
      </Cell>
    </Grid>
  );
}
