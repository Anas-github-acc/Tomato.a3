import Link from "next/link";
import { Sparkles, FileText, FlaskConical, CloudUpload, Bot, Bike, Route } from "lucide-react";
import { Cell, Grid } from "@/components/layout/grid";
import { Rotator } from "@/components/layout/rotator";
import { Scooter } from "@/components/brand/scooter";
import { GitHub } from "@/components/brand/social";
import { fileUrl, getRepoStats, REPO_URL, REPORT_URL } from "@/lib/github";

const NOUNS = ["orders", "kitchens", "riders", "routes"];

const DOCS = [
  ["Read me", "README.md", FileText, "text-amber-400"],
  ["API spec", "apps/api/docs/openapi.yaml", Route, "text-violet-500"],
  ["Test report", "docs/TEST_REPORT.md", FlaskConical, "text-emerald-500"],
  ["Deployment", "docs/deployment.md", CloudUpload, "text-orange-500"],
  ["AI support", "docs/ai-support.md", Bot, "text-purple-700"],
  ["Simulator", "docs/simulator.md", Bike, "text-blue-500"],
] as const;

const RAIL = "hidden divide-y divide-dashed divide-light-grey border-dashed border-light-grey pt-14 font-mono text-dark-grey lg:block";

export async function Hero() {
  const repo = await getRepoStats();

  return (
    <div className="relative border-y border-grey">
      <Grid cols={6} frameLine="bg-grey" skip={[1, 5]} className="overflow-hidden md:min-h-[653px]">
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 hidden size-full text-[oklch(.42_.06_268)] opacity-[.13] [mask-image:linear-gradient(#000_6%,#000_16%,transparent_48%)] md:block"
        >
          <pattern id="waves" width="64" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
            <path d="M0 10C11.6 2 20.4 2 32 10S52.4 18 64 10" stroke="currentColor" fill="none" />
          </pattern>
          <rect width="100%" height="100%" fill="url(#waves)" />
        </svg>

        <Cell col={1} row={1} className={`${RAIL} border-r`}>
          <div className="py-4 pr-4 pl-8 text-lg leading-[27px]">Dispatch Engine</div>
          <dl className="space-y-4 py-4 pl-8">
            <Stat label="A rider found in" value="18.6s" note="on average" />
            <Stat label="Double-assignments" value="0" note="in a 300-order test" />
          </dl>
          <dl className="py-4 pl-8">
            <Stat label="Delivered" value="274 of 300" note="26 still on the road at cutoff" />
          </dl>
          <dl className="space-y-4 py-4 pl-8">
            <Stat label="Nearby riders" value="H3" note="hex search" />
            <Stat label="Order queue" value="Redis Streams" />
          </dl>
        </Cell>

        <Cell col={2} span={4} row={1} className="flex flex-col justify-end px-6 py-12 md:max-lg:![grid-column:1/-1] lg:p-16 lg:pb-20">
          <div className="bob mb-2 flex h-[249px] w-40 flex-col items-center self-end lg:-mb-16">
            <Scooter className="h-[190px] w-40 text-ink [&_rect]:fill-yellow" />
            <span className="mt-4 h-6 w-20 -skew-x-[55deg] bg-ink" />
          </div>

          <div className="pill-in mb-0 hidden items-center gap-2 lg:flex">
            <span className="h-6 rounded-full bg-[linear-gradient(90deg,#0c4a6e_0%,#7e22ce_32%,#dc2626_58%,#f97316_78%,#fbbf24_100%)] p-[1.5px]">
              <span className="flex h-full items-center rounded-full bg-white px-2">
                <span className="bg-[linear-gradient(90deg,#0c4a6e_0%,#7e22ce_32%,#dc2626_58%,#f97316_78%,#fbbf24_100%)] bg-clip-text font-mono text-xs font-bold tracking-[0.3px] text-transparent">
                  TESTED
                </span>
              </span>
            </span>
            <a href={REPORT_URL} target="_blank" rel="noreferrer" className="group font-mono text-xs text-dark-grey hover:underline">
              See how a 300-order test went <span className="inline-block transition-transform duration-300 group-hover:translate-x-2">→</span>
            </a>
          </div>

          <h1 className="fade-up mt-3 mb-8 max-w-[750px] text-[40px] leading-[50px] font-bold tracking-[-0.05em] text-gray-900 md:text-h1">
            Food gets there. Without the <span className="italic">chaos.</span>
          </h1>

          <p className="text-hero-lead max-w-[660px]">
            <Words text="Less juggling of" from={0} />{" "}
            <Rotator words={NOUNS} />
            <Words text=", more hot food at the door." from={3} />{" "}
            <Link href="#platform" className="group inline-flex items-center gap-1.5 whitespace-nowrap">
              <Sparkles className="size-[1.2em] text-ink transition-transform duration-[600ms] ease-[cubic-bezier(.34,1.56,.64,1)] group-hover:scale-110 group-hover:rotate-90" />
              <span className="border-b-2 border-ink text-gray-800">This is how</span>
            </Link>
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/order/demo" className="btn btn-primary !h-10 !px-6 !font-bold">See live demo</Link>
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-outline !h-10 !px-6 !font-bold">View the code</a>
          </div>
        </Cell>

        <Cell col={6} row={1} className={`${RAIL} border-l text-right`}>
          <div className="py-4 pr-8 text-lg leading-[27px]">
            GitHub
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="flex items-center justify-end gap-3 hover:text-ink">
              {repo ? `${repo.stars} ${repo.stars === 1 ? "star" : "stars"}` : "Repository"} <GitHub className="size-5" />
            </a>
          </div>
          <div className="py-4 pr-8">
            <p className="text-sm">Docs</p>
            <ul className="mt-2 space-y-2">
              {DOCS.map(([label, path, Icon, color]) => (
                <li key={label}>
                  <a href={fileUrl(path)} target="_blank" rel="noreferrer" className="flex items-center justify-end gap-3 text-sm font-medium text-ink underline">
                    {label}
                    <Icon className={`size-5 shrink-0 ${color}`} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Cell>
      </Grid>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-mono-eyebrow">{label}</dt>
      <dd className="text-lg leading-[27px] font-bold text-ink">{value}</dd>
      {note && <dd className="text-mono-eyebrow">{note}</dd>}
    </div>
  );
}

function Words({ text, from }: { text: string; from: number }) {
  return text.split(" ").map((word, i) => (
    <span key={word}>
      {i > 0 && " "}
      <span className="word-in" style={{ animationDelay: `${320 + (from + i) * 32}ms` }}>{word}</span>
    </span>
  ));
}
