import Link from "next/link";
import type { ReactNode } from "react";
import { Cell, Grid } from "@/components/layout/grid";
import { TechGrid } from "@/components/layout/tech-grid";

/* Zig-zag outline: each cell draws only its own dashed edges. */
const DASH = "border-dashed border-gray-500";

export function ComposableApi() {
  return (
    <Grid id="api">
      <Cell col={1} row={1} className={`border-b border-l px-6 pt-10 pb-12 md:pr-8 md:pl-14 ${DASH}`}>
        <h2 className="text-h2">Future-proof your dispatch with composable API</h2>
        <p className="text-lead mt-16">
          Integrate anything, adapt to everything. Extend the dispatcher experience on top of the Tomato dashboard. Keep everything in sync across the stack with our expressive API and 160+ webhooks.
        </p>
      </Cell>

      <Cell col={2} row={1} className={`md:![grid-row:1/span_2] md:border-b md:border-l ${DASH}`}>
        <MountPoints />
        <Copy>
          <p><b>Dashboard UI Extensions.</b> Plug in your own UI with 45+ flexible mount points. Add tools, shortcuts and custom views directly into the Tomato dashboard, no forks or hacks required.</p>
          <Link href="#api" className="mt-4 inline-block text-sm text-dark-grey">Read more →</Link>
        </Copy>
      </Cell>

      <Cell col={3} row={1} className={`md:![grid-row:1/span_2] md:border-b ${DASH}`}>
        <CodeWindows />
        <Copy>
          <p><b>Control payloads.</b> Use subscription queries to shape the data you receive. Harden your apps and control the flow of information.</p>
          <p className="mt-4"><b>Add filters.</b> Reduce the noise by getting only the relevant events.</p>
        </Copy>
      </Cell>

      <Cell col={1} row={2} className="max-md:![grid-row:auto]">
        <Wheel />
      </Cell>

      <Cell col={1} row={3} className={`border-b max-md:![grid-row:auto] ${DASH}`}>
        <Copy><p><b>Query smarter.</b> Use robust GraphQL for granular control across all your experiences, apps and services.</p></Copy>
      </Cell>
      <Cell col={2} row={3} className={`border-b max-md:![grid-row:auto] ${DASH}`}>
        <Copy><p><b>Tech agnostic.</b> Stay independent, move fast. Use the stack that you love with our service-oriented architecture.</p></Copy>
      </Cell>
      <Cell col={3} row={3} className={`flex items-center border-r border-b px-8 py-10 max-md:![grid-row:auto] ${DASH}`}>
        <TechGrid />
      </Cell>
    </Grid>
  );
}

function Copy({ children }: { children: ReactNode }) {
  return <div className="text-feature px-8 py-12">{children}</div>;
}

function MountPoints() {
  return (
    <svg viewBox="0 0 300 345" className="mx-auto block w-full max-w-[300px] pt-6 text-ink" aria-label="Dashboard mount points">
      <rect x="23" y="98" width="272" height="164" rx="8" className="fill-dirty-cream" />
      <path d="M75 98v164M229 98v164M75 167h220M75 236h220M229 135h66M229 203h66" stroke="#fffef8" strokeWidth="4" />
      <g className="fill-yellow" stroke="#4a4947" strokeDasharray="3 3">
        <rect x="23" y="98" width="51" height="164" rx="6" />
        <rect x="231" y="181" width="62" height="41" />
        <circle cx="213" cy="111" r="11" />
        {[231, 241, 249].map((y) => <rect key={y} x="234" y={y} width="52" height="5" />)}
      </g>
      {[["Main Menu", 36, 124, 76], ["Tools", 149, 82, 50], ["Apps", 204, 189, 44], ["Shortcut Link", 131, 251, 110]].map(([label, x, y, w]) => (
        <g key={label}>
          <rect x={x} y={y} width={w} height="24" rx="12" fill="#fff" stroke="#161819" />
          <text x={Number(x) + Number(w) / 2} y={Number(y) + 16} textAnchor="middle" className="fill-ink font-mono text-[11px]">{label}</text>
        </g>
      ))}
    </svg>
  );
}

function CodeWindows() {
  return (
    <div className="relative mx-auto h-[345px] w-full max-w-[390px] font-mono text-[9px] leading-[11px]" aria-hidden>
      <pre className="absolute top-20 left-4 h-[172px] w-[248px] rounded-lg bg-ink p-5 pt-8 text-white/70">{`subscription {
  event {
    ...on OrderPickedUp {
      order {
        id
        eta
        rider
      }
    }
  }
}`}</pre>
      <pre className="absolute top-[156px] right-4 h-[154px] w-[228px] rounded-lg border border-half-grey bg-dirty-cream p-4 pt-9 text-ink">
        <span className="absolute top-3 right-4 rounded bg-half-grey px-2">my-endpoint/orderPickedUp</span>
        {`{
  "data": {
    "order": {
      "id": "T3JkZXI6NDgyMQ==",
      "eta": "4 min",
      "rider": "A. Khan"
    }
  }
}`}
      </pre>
    </div>
  );
}

function Wheel() {
  const points = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return [100 + Math.cos(a) * 54, 100 + Math.sin(a) * 54, i * 60] as const;
  });
  const at = (i: number) => `${points[i][0].toFixed(1)},${points[i][1].toFixed(1)}`;
  return (
    <svg viewBox="0 0 200 200" className="mx-auto block size-[200px] py-2 text-ink" fill="none" stroke="currentColor" aria-label="GraphQL wheel">
      <polygon points={[0, 1, 2, 3, 4, 5].map(at).join(" ")} strokeWidth="6" />
      <polygon points={[0, 2, 4].map(at).join(" ")} strokeWidth="6" />
      {points.map(([x, y, deg]) => (
        <g key={deg}>
          <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r="13" fill="currentColor" />
          <path d="M96 33l-4-17q8-14 16 0l-4 17zM100 16v14" transform={`rotate(${deg} 100 100)`} strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}
