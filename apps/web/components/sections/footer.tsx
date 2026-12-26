import { execSync } from "node:child_process";
import Link from "next/link";
import { Activity, GitCommitHorizontal, Tag } from "lucide-react";
import { Discord, GitHub, LinkedIn, XLogo } from "@/components/brand/social";

const COLUMNS: [string, [string, string][]][] = [
  ["Product", [["Dashboard", "#platform"], ["Rider app", "/rider"], ["Live tracking", "/order/demo"], ["Routing", "#platform"], ["Payouts", "#platform"], ["Dispatch API", "#api"], ["Extensions", "#api"], ["Headless", "#platform"]]],
  ["Resources", [["Made-to-Measure Dispatch", "#pricing"], ["Composable Delivery", "#api"], ["Headless Dispatch", "#api"], ["Dispatch as Code", "#api"], ["Multi-city Operations", "#platform"], ["Franchises", "#case-studies"], ["Marketplace", "#platform"], ["Case Studies", "#case-studies"], ["Partners", "#community"]]],
  ["Developers", [["API Documentation", "#api"], ["Status Page", "#"], ["Open source", "#community"], ["Community: Discord", "#community"], ["Tech Blog", "#manifesto"]]],
  ["Comparisons", [["Open Source Dispatch", "#community"], ["Managed Dispatch Hosting", "#pricing"], ["In-house vs Tomato", "#pricing"], ["Aggregators vs Tomato", "#pricing"]]],
  ["Company", [["Contact us", "/signup"], ["Careers", "#community"], ["Blog", "#manifesto"]]],
];

const sha = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? execSync("git rev-parse --short HEAD").toString().trim();

export function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto max-w-[1320px] px-8 py-16">
        <div className="flex flex-wrap gap-16">
          {COLUMNS.map(([heading, links]) => (
            <div key={heading} className="min-w-fit flex-1">
              <h3 className="text-footer-head">{heading}</h3>
              <ul className="mt-4 space-y-2">
                {links.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href} className="text-footer-link hover:text-ink">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <ul className="ml-auto space-y-4 font-mono text-sm font-medium">
            {[[Tag, "v0.1 build"], [GitCommitHorizontal, sha], [Activity, "status.tomato.dev"]].map(([Icon, label]) => {
              const Mark = Icon as typeof Tag;
              return (
                <li key={label as string} className="flex items-center gap-2">
                  <span className="flex size-10 items-center justify-center rounded-full bg-ink text-cream">
                    <Mark className="size-4" />
                  </span>
                  {label as string}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="mt-20 flex flex-wrap items-center justify-between gap-6">
          <ul className="text-footer-link flex flex-wrap gap-4">
            <li>Manage Cookies Settings</li>
            <li>© Copyright 2026 Tomato Labs</li>
            <li>Terms of use</li>
            <li>Privacy policy</li>
          </ul>
          <ul className="flex gap-6 text-gray-500" aria-label="Social">
            {[GitHub, Discord, XLogo, LinkedIn].map((Icon, i) => (
              <li key={i}><Icon className="size-6" /></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
