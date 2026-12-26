import Link from "next/link";
import { Bike, Box, Gauge, KeyRound, Plus, Server, UsersRound, Wrench } from "lucide-react";
import { Cell, Grid } from "@/components/layout/grid";

const FEATURES = [
  [Gauge, "Built for scale.", "Infrastructure that holds up on peak nights, with health checks and failover."],
  [KeyRound, "Built for control.", "Total engineering control. Full stack ownership. Transparent terms, no lock-in."],
  [Wrench, "Engineer-led onboarding.", "You don't have to figure it all out yourself. Our engineers help your team launch."],
  [UsersRound, "Core team.", "Direct access to the people who built Tomato. Expertise straight from the source."],
] as const;

const SNAPSHOTS = [
  ["Monday zone update", "16/09/2026, 16:27", "Saffron Downtown"],
  ["Friday surge rules", "16/09/2026, 19:14", "Saffron Downtown"],
  ["Payout update Q3", "16/09/2026, 19:14", "Crust Club North"],
];

export function ManagedService() {
  return (
    <Grid>
      <Cell col={1} row={1}>
        <div className="sticky top-32 flex flex-col items-start gap-4 p-8">
          <p className="flex items-center gap-2 font-mono text-sm font-medium text-dark-grey">
            <Bike className="size-[18px]" />
            Tomato Cloud
          </p>
          <h2 className="text-h2">
            You run.
            <br />
            We do your dispatch.
          </h2>
          <p className="text-lead mt-8">
            Our engineers join your team. The code and the data stay yours. Ship faster and scale smarter, and spend time building advantage, not babysitting infrastructure.
          </p>
          <Link href="/signup" className="btn btn-primary mt-8">Talk to a human</Link>
        </div>
      </Cell>

      <Cell col={2} span={2} row={1} className="bg-cream">
        <div className="grid md:grid-cols-2 md:[&>*:nth-child(odd)]:border-r">
          {FEATURES.map(([Icon, lead, text]) => (
            <div key={lead} className="flex items-center gap-4 border-b border-light-grey p-10">
              <span className="flex size-20 shrink-0 items-center justify-center">
                <Icon className="size-16 text-ink" strokeWidth={1} />
              </span>
              <p className="text-feature"><b>{lead}</b> {text}</p>
            </div>
          ))}
        </div>

        <div className="relative z-10 -my-[17px] mr-4 flex justify-end">
          <Link href="#api" className="rounded-2xl border border-grey bg-white px-4 py-1 font-mono text-base text-ink hover:border-dark-grey">
            Beyond hosting →
          </Link>
        </div>

        <div className="overflow-hidden border-b border-light-grey pb-12">
          <h3 className="text-h3 px-10 pt-10 pb-12">Create: Projects, Sandboxes, Snapshots</h3>
          <div className="flex items-start gap-16 pl-10">
            <div className="w-60 shrink-0 text-sm text-dark-grey">
              <p className="mb-3 text-[10px] uppercase">Projects</p>
              <p className="flex items-center gap-2 py-2"><Server className="size-[18px]" /> Tomato Eleven Cities <Plus className="ml-auto size-4" /></p>
              <ul className="ml-2 border-l border-dark-grey">
                <li className="flex items-center gap-2 rounded-r-md bg-dirty-cream py-2 pr-2 pl-2">
                  <Box className="size-4" /> Saffron Downtown
                  <span className="ml-auto rounded-[4px] bg-yellow px-1.5 py-0.5 text-[10px]">Production</span>
                </li>
                <li className="flex items-center gap-2 py-2 pl-2"><Box className="size-4" /> Crust Club North</li>
              </ul>
            </div>
            <div className="hidden w-[560px] shrink-0 text-[11px] sm:block">
              <div className="mb-2 grid grid-cols-[180px_140px_1fr] pl-[52px] text-[9px] text-gray-500 uppercase">
                <span>Snapshot name</span><span>Creation date</span><span>Environment</span>
              </div>
              {SNAPSHOTS.map(([name, date, env], i) => (
                <div key={name} className="-mt-px grid h-[42px] grid-cols-[20px_160px_140px_1fr] items-center gap-x-4 rounded-l-md border border-light-grey bg-white pl-4 whitespace-nowrap" style={{ marginLeft: i * 44 }}>
                  <span className="size-3 rounded-[2px] border border-grey" />
                  <span>{name}</span>
                  <span className="text-gray-600">{date}</span>
                  <span className="w-fit rounded-full border border-dashed border-grey px-3 py-0.5">{env}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <h3 className="text-h3 border-b border-light-grey px-10 pt-10 pb-8">Scale: Peak Fridays should buzz, not burn</h3>
        <dl className="grid divide-y divide-light-grey md:grid-cols-3 md:divide-x md:divide-y-0">
          {[
            ["Dispatching", "50K", "orders daily"],
            ["Routing at p99", "238MS", "route latency"],
            ["Live in", "12", "cities"],
          ].map(([label, value, note]) => (
            <div key={label} className="px-10 py-8 pb-10">
              <dt className="font-mono text-sm text-dark-grey uppercase">{label}</dt>
              <dd className="text-stat mt-2">{value}</dd>
              <dd className="mt-1 font-mono text-sm text-dark-grey uppercase">{note}</dd>
            </div>
          ))}
        </dl>
      </Cell>
    </Grid>
  );
}
