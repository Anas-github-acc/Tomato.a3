"use client";

import { useState, type ReactNode } from "react";
import { ShipWheel } from "lucide-react";
import { DashedDivider } from "@/components/layout/dashed-divider";
import { TechGrid } from "@/components/layout/tech-grid";
import { Scooter } from "@/components/brand/scooter";
import { Restaurant } from "@/components/brand/restaurant";
import { House } from "@/components/brand/house";

const TABS = [
  ["Control everything in one place", Dashboard],
  ["Build fast, integrate freely", BuildFast],
  ["Grow without replatforming", Grow],
  ["Own your stack, own your future", OwnStack],
] as const;

export function FeatureTabs() {
  const [active, setActive] = useState(0);
  const Panel = TABS[active][1];

  return (
    <div className="border-t border-light-grey">
      <section
        id="platform"
        className="mx-auto grid min-h-[700px] w-[calc(100%-32px)] max-w-[1320px] scroll-mt-20 grid-cols-[minmax(0,1fr)] content-start border-x border-light-grey md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
      >
        <div className="border-dashed border-light-grey p-8 pt-14 md:border-r">
          <p className="text-mono-eyebrow flex items-center gap-2 text-ink">
            <ShipWheel className="size-[0.9em] shrink-0" />
            Take full control of your deliveries
          </p>
          <h2 className="text-h2 mt-4 pb-6">
            Built for kitchens,
            <br />
            loved by dispatchers
          </h2>
          <ul role="tablist" className="mt-10">
            {TABS.map(([label], i) => (
              <li key={label} className="mb-2">
                <button
                  type="button"
                  role="tab"
                  aria-selected={active === i}
                  onClick={() => setActive(i)}
                  className={`flex w-fit cursor-pointer items-center gap-4 rounded-[6px] border-2 p-2 text-left transition ${
                    active === i ? "border-ink text-ink" : "border-dirty-cream bg-dirty-cream text-dark-grey hover:text-black"
                  }`}
                >
                  <span className="font-mono text-sm">0{i + 1}</span>
                  <span className="text-sm leading-[19.25px] font-semibold">{label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div role="tabpanel" className="min-w-0">
          <Panel />
        </div>
      </section>
    </div>
  );
}

function Dashboard() {
  const rows = [
    ["#4821", "Saffron & Co", "A. Khan", "4 min", "En route"],
    ["#4820", "Crust Club", "R. Patel", "9 min", "Picked up"],
    ["#4819", "Biryani Bros", "M. Lee", "12 min", "Matching"],
    ["#4818", "Wok/Express", "S. Ali", "2 min", "En route"],
    ["#4817", "Rollhouse", "J. Roy", "6 min", "Picked up"],
  ];
  return (
    <>
      <div className="grid h-[466px] grid-cols-[130px_minmax(0,1fr)] overflow-hidden text-[10px] text-ink [mask-image:linear-gradient(to_bottom,#000_50%,transparent)]" aria-label="Tomato dispatch dashboard preview">
        <ul className="hidden space-y-4 border-r border-light-grey p-4 sm:block">
          <li className="font-bold">Tomato Dashboard</li>
          {["Home", "Orders", "Riders", "Kitchens", "Zones", "Payouts", "Webhooks", "Settings"].map((item) => (
            <li key={item} className={item === "Orders" ? "-mx-2 rounded bg-dirty-cream px-2 py-1 font-semibold" : "text-dark-grey"}>{item}</li>
          ))}
        </ul>
        <div className="col-span-2 m-3 overflow-hidden border border-light-grey bg-white sm:col-span-1">
          <div className="flex items-center justify-between border-b border-light-grey p-3">
            <span className="text-base font-semibold">Live dispatch</span>
            <span className="rounded-[4px] bg-button px-3 py-1.5 text-white">Assign rider</span>
          </div>
          <svg viewBox="0 0 700 180" preserveAspectRatio="xMidYMid slice" className="h-[180px] w-full bg-cream" fill="none" stroke="currentColor">
            <g className="text-half-grey">
              {[30, 72, 118, 156].map((y) => <path key={y} d={`M0 ${y}L700 ${y - 22}`} />)}
              {[60, 150, 238, 330, 430, 520, 620].map((x) => <path key={x} d={`M${x} 0l34 180`} />)}
            </g>
            <path d="M90 140L204 134 190 62 372 50 386 118 588 104" strokeWidth="2.5" />
            <path d="M160 24L330 18 352 160" strokeDasharray="5 5" />
            {[[90, 140], [588, 104], [160, 24], [352, 160]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" className="fill-yellow" />)}
            <circle cx="372" cy="50" r="8" className="fill-ink" />
          </svg>
          <table className="w-full text-left">
            <thead className="border-y border-light-grey text-dark-grey">
              <tr>{["Order", "Kitchen", "Rider", "ETA", "Status"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row[0]} className="border-b border-light-grey">
                  {row.map((cell) => <td key={cell} className="px-3 py-2.5">{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <DashedDivider />
      <div className="grid md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
        <p className="text-mono-body p-8 text-ink">
          <b>Not just APIs.</b> Together with a powerful API comes a fast, extensible dispatch dashboard built for humans.
        </p>
        <span className="bg-light-grey" />
        <ul className="text-feature space-y-4 p-8">
          <li><b>Batteries included.</b> Orders, riders, zones, payouts, …</li>
          <li><b>Extensible.</b> Both API and Dashboard UI.</li>
          <li><b>Efficient.</b> Even on Friday night.</li>
        </ul>
      </div>
      <EmptyRow />
    </>
  );
}

function BuildFast() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-6 border-b border-light-grey px-12 py-5">
        <p className="text-mono-body text-ink">Extend Tomato with any stack:</p>
        <TechGrid />
      </div>
      <div className="grid md:grid-cols-2 md:[&>*:nth-child(odd)]:border-r">
        {[
          ["Automation.", "Automate your workflows end-to-end. Codify zones, payouts and dispatch rules, then version everything through commits."],
          ["Modelling.", "Delivery needs precise, structured data. Define kitchens, riders and vehicles with custom attributes and metadata."],
          ["Delegation.", "Extend or override default matching with synchronous callbacks and granular permissions."],
          ["Observability.", "Trace every order with precision. Detect every routing slowdown and ship fixes fast with OpenTelemetry."],
        ].map(([lead, text], i) => (
          <div key={lead} className="border-b border-light-grey px-12 py-14">
            {i === 3 && <span className="mb-1 inline-block rounded-full bg-yellow px-2 py-0.5 text-[8px] font-bold ring-1 ring-amber-200 ring-inset">BETA</span>}
            <p className="text-feature"><b>{lead}</b> {text}</p>
          </div>
        ))}
      </div>
      <EmptyRow />
    </>
  );
}

function Grow() {
  const nodes = [
    ["Web", 40, 50], ["Mobile", 40, 190], ["Kiosk", 40, 330],
    ["Rider app", 640, 50], ["Kitchen screen", 640, 190], ["Support", 640, 330],
  ] as const;
  return (
    <>
      <svg viewBox="0 0 800 420" className="aspect-[1400/800] w-full text-ink" fill="none" stroke="currentColor">
        {nodes.map(([label, x, y]) => (
          <g key={label}>
            <path d={`M${x + 60} ${y + 17}C${x < 400 ? x + 220 : x - 100} ${y + 17} ${x < 400 ? 220 : 580} 207 ${x < 400 ? 330 : 470} 207`} strokeDasharray="4 4" />
            <rect x={x} y={y} width="120" height="34" rx="17" className="fill-white" />
            <text x={x + 60} y={y + 21} textAnchor="middle" stroke="none" fill="currentColor" className="font-mono text-[11px]">{label}</text>
          </g>
        ))}
        <rect x="330" y="142" width="140" height="130" rx="16" className="fill-yellow" />
        <Scooter x="355" y="160" width="90" height="60" />
        <text x="400" y="250" textAnchor="middle" stroke="none" fill="currentColor" className="text-[15px] font-bold">Tomato API</text>
        <Restaurant x="195" y="70" width="60" height="60" />
        <House x="545" y="285" width="60" height="60" />
      </svg>
      <div className="grid md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
        <p className="text-mono-body p-8 text-ink">
          <b>From one kitchen to global.</b> Start small, scale to multi-city operations without switching platforms. Tomato is the last dispatch backend you will ever need.
        </p>
        <span className="bg-light-grey" />
        <ul className="text-feature space-y-4 p-8">
          <li><b>Omnichannel.</b> Take orders from every channel: web, mobile, kiosk, agentic and beyond.</li>
          <li><b>Headless dispatch.</b> Put different storefronts on the same delivery backend.</li>
          <li><b>Fleets and franchises.</b> Run own riders and partner fleets in one queue.</li>
          <li><b>Open source.</b> Full control and freedom to scale. No black boxes, no lock-in.</li>
        </ul>
      </div>
    </>
  );
}

function OwnStack() {
  return (
    <>
      <div className="grid md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
        <div className="px-12 py-14">
          <p className="text-mono-body text-ink"><b>Own your stack.</b> Your code. Your data. Your choice of what runs where. Replace any part or move to self-hosting without vendor lock-in.</p>
          <figure className="pt-[72px]">
            <span className="text-4xl font-bold text-dark-grey">“</span>
            <blockquote className="text-quote text-ink">Moving off a black-box dispatcher was a bold call, but it was the one that let us fix our own Friday nights.</blockquote>
            <figcaption className="mt-6 text-right text-sm"><b>Priya Raman</b>, CTO</figcaption>
          </figure>
        </div>
        <span className="bg-light-grey" />
        <ul className="text-feature">
          {[
            ["Not a black box.", "Tomato is available as open source code, transparent by design."],
            ["Your data stays yours.", "We don’t own it, we don’t sell it, and we don’t market with it."],
            ["Open standards only.", "Built on open standards, not proprietary tech and throwaway knowledge."],
            ["No hostages.", "Never get trapped by a delivery platform again."],
          ].map(([lead, text]) => (
            <Row key={lead}>
              <b>{lead}</b> {text}
            </Row>
          ))}
        </ul>
      </div>
      <EmptyRow />
    </>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <li className="border-b border-light-grey px-12 py-8">{children}</li>;
}

function EmptyRow() {
  return (
    <div aria-hidden className="hidden h-24 grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] border-t border-dashed border-light-grey md:grid">
      <span />
      <span className="bg-light-grey" />
    </div>
  );
}
