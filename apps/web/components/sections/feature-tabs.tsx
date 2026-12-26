"use client";

import { useState, type ReactNode } from "react";
import { ShipWheel } from "lucide-react";
import { DashedDivider } from "@/components/layout/dashed-divider";
import { TechGrid } from "@/components/layout/tech-grid";
import { Scooter } from "@/components/brand/scooter";
import { Restaurant } from "@/components/brand/restaurant";
import { House } from "@/components/brand/house";

const TABS = [
  ["Dispatch engine", Engine],
  ["Build on open specs", BuildFast],
  ["Scale from one city", Grow],
  ["Own your stack", OwnStack],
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
            riders and eaters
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

function Engine() {
  const rows = [
    ["Orders created", "300 / 300"],
    ["Delivered at cutoff", "274"],
    ["Double-assignments", "0"],
    ["Riders over capacity", "0"],
    ["Request errors", "0"],
    ["Average time to assign", "18.6 s"],
  ];
  return (
    <>
      <div className="h-[466px] overflow-hidden p-3 text-xs text-ink">
        <div className="border border-light-grey bg-white">
          <p className="border-b border-light-grey p-3 text-base font-semibold">300-order test run</p>
          <svg viewBox="0 0 700 180" preserveAspectRatio="xMidYMid slice" aria-hidden className="h-[180px] w-full bg-cream" fill="none" stroke="currentColor">
            <g className="text-half-grey">
              {[30, 72, 118, 156].map((y) => <path key={y} d={`M0 ${y}L700 ${y - 22}`} />)}
              {[60, 150, 238, 330, 430, 520, 620].map((x) => <path key={x} d={`M${x} 0l34 180`} />)}
            </g>
            <path d="M90 140L204 134 190 62 372 50 386 118 588 104" strokeWidth="2.5" />
            <path d="M160 24L330 18 352 160" strokeDasharray="5 5" />
            {[[90, 140], [588, 104], [160, 24], [352, 160]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" className="fill-yellow" />)}
            <circle cx="372" cy="50" r="8" className="fill-ink" />
          </svg>
          <dl>
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between border-t border-light-grey px-3 py-2.5">
                <dt className="text-dark-grey">{label}</dt>
                <dd className="font-mono">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <DashedDivider />
      <div className="grid md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
        <p className="text-mono-body p-8 text-ink">
          <b>One Go service.</b> It takes the order, finds the riders nearby and keeps the customer posted. The web app is built with Next.js.
        </p>
        <span className="bg-light-grey" />
        <ul className="text-feature space-y-4 p-8">
          <li><b>Nearest rider first.</b> H3 hex cells narrow the search.</li>
          <li><b>Queued.</b> Ready orders wait on a Redis Stream.</li>
          <li><b>No doubles.</b> Postgres decides who wins an order.</li>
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
          ["OpenAPI first.", "The HTTP surface is written down in one spec, served by the API itself with a docs page."],
          ["Typed client.", "A TypeScript client is generated from the spec, and CI fails if the two drift apart."],
          ["Signed payments.", "The payment webhook checks an HMAC signature and ignores replays."],
          ["Roles built in.", "JWT auth keeps customers, riders and admins to their own actions."],
        ].map(([lead, text]) => (
          <div key={lead} className="border-b border-light-grey px-12 py-14">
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
    ["Customer web", 40, 50], ["Payments", 40, 190], ["Support AI", 40, 330],
    ["Rider web", 640, 50], ["Postgres", 640, 190], ["Redis", 640, 330],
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
        <text x="400" y="250" textAnchor="middle" stroke="none" fill="currentColor" className="text-[15px] font-bold">Go API</text>
        <Restaurant x="195" y="70" width="60" height="60" />
        <House x="545" y="285" width="60" height="60" />
      </svg>
      <div className="grid md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
        <p className="text-mono-body p-8 text-ink">
          <b>Start with one city.</b> Orders live in Postgres and the queue lives in Redis, so you can add API tasks as the evenings get busier.
        </p>
        <span className="bg-light-grey" />
        <ul className="text-feature space-y-4 p-8">
          <li><b>Stateless API tier.</b> Scale out on ECS Fargate by raising the task count.</li>
          <li><b>Shared queue.</b> Workers read one Redis Streams consumer group.</li>
          <li><b>Radius you control.</b> Search distance and offer timeout are settings.</li>
          <li><b>Honest limit.</b> The demo runs one task and one Redis node.</li>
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
          <p className="text-mono-body text-ink"><b>Own your stack.</b> The code, the database and the servers are yours to choose.</p>
          <p className="text-quote mt-10 text-ink">
            Everything is in one repository: the Go API, the Next.js web app, the Terraform and the test report with its raw logs.
          </p>
        </div>
        <span className="bg-light-grey" />
        <ul className="text-feature">
          {[
            ["Not a black box.", "Every rule that picks a rider is in the repo."],
            ["Your data stays yours.", "It sits in the database you connect."],
            ["Terraform included.", "The AWS setup is written down, not clicked together."],
            ["No licensing fees.", "There is nothing to pay the project. You pay your own cloud bill."],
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
