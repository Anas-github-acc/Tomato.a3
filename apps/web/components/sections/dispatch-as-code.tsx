import Link from "next/link";
import { SquareTerminal } from "lucide-react";
import { Cell, Grid } from "@/components/layout/grid";

const YAML: [string, string?][] = [
  ["# complete dispatch configuration example"],
  ["city:"],
  ["  name: ", '"Bengaluru"'],
  ["  timezone: ", '"Asia/Kolkata"'],
  ["  autoAssign: ", "true"],
  ["  batchOrders: ", "True"],
  ["  zones:"],
  ["    - name: ", '"Indiranagar"'],
  ["      radiusKm: ", "4"],
  ["      surge: ", '"auto"'],
  ["      m"],
];

export function DispatchAsCode() {
  return (
    <>
      <Grid lines="frame">
        <Cell span={3} className="!bg-transparent">
          <div className="relative flex translate-y-1/2 items-center">
            <span className="w-10 border-t border-dashed border-gray-500" />
            <span className="text-mono-eyebrow flex items-center gap-3 bg-cream px-3 text-ink">
              <SquareTerminal className="size-5" />
              Dispatch as Code
            </span>
          </div>
        </Cell>
      </Grid>
      <div className="relative z-0">
        <Grid lines="frame">
          <Cell span={3}>
            <div className="border-x border-b border-dashed border-gray-500">
              <div className="grid lg:grid-cols-[2fr_1fr]">
                <div className="px-6 py-[104px] md:pl-14">
                  <h2 className="text-h2 !font-extrabold">
                    Your delivery flows
                    <br />
                    codified, versioned, and monitored.
                  </h2>
                  <p className="text-lead mt-10">
                    Manage, evolve, and recreate your entire operation in a fully automated way. <Link href="#api" className="underline underline-offset-4">See how Dispatch as Code works</Link>.
                  </p>
                  <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-4 text-lg leading-[27px] tracking-[-0.45px]">
                    <li className="max-w-[228px]"><b>Faster deployments</b> with automated CI/CD pipelines.</li>
                    <li className="max-w-[188px]"><b>Modern DX</b> for strong developer productivity.</li>
                    <li className="max-w-[320px]"><b>Use AI</b> to accelerate your development team across the entire workflow.</li>
                  </ul>
                </div>
                <div className="self-center p-6 lg:p-7">
                  <Window dark className="h-[265px]">
                    <pre className="mt-4 px-3 text-[11px] leading-[15px] text-white/60">
                      {YAML.map(([key, value], i) => (
                        <div key={key + i}>
                          {key}
                          <b className="text-white">{value}</b>
                          {i === YAML.length - 1 && <span className="blink ml-px inline-block h-3 w-1.5 bg-white align-middle" />}
                        </div>
                      ))}
                    </pre>
                  </Window>
                </div>
              </div>
            </div>
          </Cell>
        </Grid>

        <Grid>
          <Panel col={1} lead="Configurator." text="Automate zones, payouts and every model. Sync between the Tomato API and your repository with our CLI tool.">
            <Window className="h-[161px]">
              <pre className="px-3 pt-8 text-[11px]">npx @tomato/configurator@latest start</pre>
            </Window>
          </Panel>
          <Panel col={2} lead="Delegation." text="Extend Tomato’s default flows through external services with synchronous webhooks.">
            <Window className="h-[161px]">
              <pre className="px-3 pt-3 text-[11px] leading-4">{`subscription {
  event {
    ... on OrderPickedUp {
      order  {
        id
        eta
        rider`}</pre>
            </Window>
          </Panel>
          <Panel col={3} lead="Dynamic Models." text="Adapt data structures on the fly for new menus or markets. Model any relationship in your system.">
            <div className="relative h-[161px] text-[10px]">
              <div className="absolute top-6 left-2 rounded-lg bg-dirty-cream p-3 pr-10">
                <p className="mb-2 font-mono font-bold">ATTRIBUTES</p>
                <p><b>Vehicle</b> Scooter</p>
                <p><b>Box</b> Insulated</p>
                <p><b>Load</b> 12 kg</p>
              </div>
              <div className="absolute top-3 left-24 flex size-28 items-center justify-center rounded-xl border border-ink bg-half-grey">
                <svg viewBox="0 0 80 80" className="size-20" fill="none" stroke="currentColor">
                  <path d="M10 24l30-14 30 14v34L40 72 10 58zM10 24l30 14 30-14M40 38v34" />
                </svg>
              </div>
              {["Masala dosa", "Cold coffee", "Paneer roll"].map((item, i) => (
                <span key={item} className="absolute rounded-full border border-ink bg-white px-3 py-0.5" style={{ top: 28 + i * 27, left: 196 - i * 12 }}>⠿ {item} ✕</span>
              ))}
              <span className="absolute bottom-1 left-52 border border-ink bg-white px-2 py-0.5 font-medium">Assign references</span>
            </div>
          </Panel>
        </Grid>

        <Grid lines="frame">
          <Cell span={3}>
            <div className="grid border border-dashed border-gray-500 lg:grid-cols-[1fr_2fr]">
              <div className="px-6 py-20 md:pl-14">
                <h3 className="text-lg font-bold">Observability</h3>
                <p className="mt-1 max-w-[340px] text-lg leading-[27px] tracking-[-0.45px]">
                  Get insight into your entire dispatch system. Use the OpenTelemetry standard to debug and react before your riders notice.
                </p>
                <Link href="#api" className="mt-4 inline-block text-sm text-dark-grey">Read more →</Link>
              </div>
              <Chart />
            </div>
          </Cell>
        </Grid>
      </div>
    </>
  );
}

function Window({ dark, className, children }: { dark?: boolean; className: string; children: React.ReactNode }) {
  return (
    <div className={`overflow-hidden p-4 font-mono ${dark ? "rounded-lg bg-ink" : "rounded-[10px] border border-light-grey bg-dirty-cream"} ${className}`}>
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => <span key={i} className={`size-2 rounded-full ${dark ? "bg-white/25" : "bg-grey"}`} />)}
      </div>
      {children}
    </div>
  );
}

function Panel({ col, lead, text, children }: { col: number; lead: string; text: string; children: React.ReactNode }) {
  return (
    <Cell col={col} row={1} className="px-6 pt-8 pb-11 max-md:![grid-row:auto] md:px-14">
      {children}
      <p className="text-feature mt-8"><b>{lead}</b> {text}</p>
    </Cell>
  );
}

function Chart() {
  const yellow = [225, 50, 14, 6, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 6, 44, 52, 56, 48, 60];
  const grey = [70, 68, 76, 52, 60, 80, 66, 90, 110, 104, 96, 58, 34, 98, 92, 100];
  const ops = [["assign", "rider.match", "2633"], ["event", "order.created", "2632"], ["event", "order.pickedup", "2537"], ["query", "route.plan", "2536"], ["event", "order.delivered", "2535"], ["query", "zones", "8"]];
  return (
    <svg viewBox="0 0 878 350" className="w-full self-end text-ink" aria-label="Dispatch metrics">
      {yellow.map((h, i) => <rect key={i} x={48 + i * 8} y={336 - h} width="7" height={h} className="fill-yellow" />)}
      {[["p50", 104], ["p75", 192], ["p90", 365], ["p99", 420]].map(([label, x]) => (
        <g key={label}>
          <text x={x} y="68" textAnchor="middle" className="fill-dark-grey font-mono text-[15px]">{label}</text>
          <path d={`M${x} 92v244`} stroke="#4a4947" strokeDasharray="6 6" />
        </g>
      ))}
      <rect x="480" y="140" width="212" height="184" rx="8" fill="#fff" stroke="#b1b1b1" />
      {grey.map((h, i) => <rect key={i} x={560 + i * 8} y={278 - h} width="6" height={h} fill="#b1b1b1" />)}
      <rect x="217" y="127" width="343" height="223" rx="10" className="fill-dirty-cream stroke-half-grey" />
      <g className="fill-ink text-[11px]">
        <text x="233" y="153" fontWeight="700" fontSize="12">Dispatch operations</text>
        <text x="233" y="188" fontWeight="700">TYPE</text>
        <text x="309" y="188" fontWeight="700">IDENTIFIER</text>
        <text x="544" y="188" textAnchor="end" fontWeight="700">↓ COUNT</text>
        {ops.map(([type, id, count], i) => (
          <g key={id}>
            <path d={`M229 ${196 + i * 22}h320`} stroke="#e0dfdc" />
            <text x="233" y={211 + i * 22}>{type}</text>
            <text x="309" y={211 + i * 22}>{id}</text>
            <text x="518" y={211 + i * 22} textAnchor="end">{count}</text>
            <rect x="522" y={204 + i * 22} width="22" height="6" />
          </g>
        ))}
      </g>
      {[["Orders dispatched", "1262", 720, 74], ["Route plans", "4790", 668, 192]].map(([label, value, x, y]) => (
        <g key={label} transform={`translate(${x} ${y})`}>
          <rect width="142" height="90" rx="6" className="fill-dirty-cream stroke-half-grey" />
          <path d="M6 82l30-6 40-18 14 10 16-30 12 14 18-20v50H6z" className="fill-yellow" />
          <text x="10" y="18" fontSize="12" fontWeight="700">{label}</text>
          <text x="71" y="66" textAnchor="middle" fontSize="42" fontWeight="700" letterSpacing="-2">{value}</text>
        </g>
      ))}
    </svg>
  );
}
