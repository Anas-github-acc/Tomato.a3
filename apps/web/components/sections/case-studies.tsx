import { Cell, Grid } from "@/components/layout/grid";
import { Scooter } from "@/components/brand/scooter";
import { REPORT_URL } from "@/lib/github";

type Run = {
  title: string;
  body: string;
  source: string;
  stats: ReadonlyArray<readonly [string, string]>;
};

const RUNS: ReadonlyArray<Run> = [
  {
    title: "300-order production run",
    body: "No double-assignments. No rider over capacity. No request errors. 274 of 300 simulated orders delivered; 26 were still on the road at cutoff.",
    source: "Internal benchmark, 100 simulated riders",
    stats: [
      ["274/300", "orders delivered"],
      ["0", "double-assignments"],
      ["18.6s", "average time to assign"],
    ],
  },
  {
    title: "Live tracking over one stream",
    body: "Open an order and the server sends a snapshot, then rider positions and fresh arrival estimates over server-sent events. A keepalive stops proxies from cutting the line.",
    source: "Measured in the test report",
    stats: [
      ["≤1s", "to the first snapshot"],
      ["SSE", "live transport"],
      ["5s", "arrival estimate refresh"],
    ],
  },
];

export function CaseStudies() {
  return (
    <Grid id="benchmarks" className="border-t border-light-grey">
      <Cell col={2} span={2} className="bg-cream">
        {RUNS.map((run, i) => (
          <article key={run.title} className="relative border-b border-light-grey">
            <div className="grid md:grid-cols-2">
              <div
                className={`flex h-[380px] justify-center overflow-hidden pt-10 ${i ? "md:order-2 md:border-l" : "md:border-r"} border-light-grey`}
              >
                <Phone />
              </div>
              <div className="flex flex-col justify-center p-5 transition-colors hover:bg-white/70">
                <div className="p-4">
                  <h3 className="text-h3">{run.title}</h3>
                  <p className="text-quote mt-4 text-gray-900">{run.body}</p>
                  <p className="mt-6 text-right text-sm">
                    <a href={REPORT_URL} target="_blank" rel="noreferrer" className="hover:underline">
                      — {run.source} <b className="ml-2">→</b>
                    </a>
                  </p>
                </div>
              </div>
            </div>
            <ul className="grid divide-y divide-light-grey border-t border-light-grey bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
              {run.stats.map(([lead, text]) => (
                <li key={text} className="px-10 py-8 text-lg leading-[27px] tracking-[-0.45px]">
                  <b className="block">{lead}</b>
                  {text}
                </li>
              ))}
            </ul>
            {i === 0 && (
              <Scooter className="absolute top-[320px] left-[420px] hidden h-[90px] w-[135px] text-ink xl:block" />
            )}
          </article>
        ))}
      </Cell>
    </Grid>
  );
}

function Phone() {
  return (
    <div
      className="h-[500px] w-[230px] shrink-0 rounded-[35px] bg-ink p-2 shadow-[0_25px_50px_-12px_rgba(0,0,0,.25)]"
      aria-hidden
    >
      <div className="relative size-full overflow-hidden rounded-[28px] bg-gray-900">
        <span className="absolute top-2 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
        <p className="pt-10 text-center text-sm font-bold text-white">Demo order</p>
        <svg viewBox="0 0 214 420" className="mt-3 w-full" fill="none" stroke="currentColor">
          <g className="text-white/15">
            {[20, 70, 130, 190, 250, 310].map((y) => (
              <path key={y} d={`M0 ${y}l214 30`} />
            ))}
            {[30, 90, 150, 200].map((x) => (
              <path key={x} d={`M${x} 0l-40 420`} />
            ))}
          </g>
          <path
            d="M50 280L72 190 132 198 150 110 172 60"
            className="text-white"
            strokeWidth="2.5"
          />
          <circle cx="50" cy="280" r="7" className="fill-white" />
          <circle cx="172" cy="60" r="7" className="fill-yellow" />
          <circle cx="132" cy="198" r="5" className="fill-yellow" />
        </svg>
        <div className="absolute inset-x-3 top-[255px] rounded-xl bg-cream p-3 text-xs">
          <p className="font-bold">Rider is 4 min away</p>
          <p className="text-gray-500">Picked up</p>
        </div>
      </div>
    </div>
  );
}
