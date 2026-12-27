import { execSync } from "node:child_process";
import Link from "next/link";
import { GitCommitHorizontal, Tag } from "lucide-react";
import { GitHub, LinkedIn, XLogo } from "@/components/brand/social";
import { fileUrl, REPO_URL, REPORT_URL } from "@/lib/github";

const COLUMNS: [string, [string, string][]][] = [
  ["Platform", [["Dispatch", "#platform"], ["Live Tracking", "/order/demo"], ["Riders", "/rider"], ["API", "/docs/api/overview"]]],
  ["Developers", [["Repository", REPO_URL], ["Docs", "/docs"], ["Architecture", "/docs/architecture"], ["Issues", `${REPO_URL}/issues`], ["OpenAPI", fileUrl("apps/api/docs/openapi.yaml")]]],
  ["Project", [["Hackathon build", REPO_URL], ["Changelog", `${REPO_URL}/commits/main`], ["Benchmark report", REPORT_URL]]],
];

const SOCIAL = [
  ["GitHub", GitHub, REPO_URL],
  ["X (no account yet)", XLogo, "#"],
  ["LinkedIn (no page yet)", LinkedIn, "#"],
] as const;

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
            {[[Tag, "v0.1 build"], [GitCommitHorizontal, sha]].map(([Icon, label]) => {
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
          <p className="text-footer-link">© 2026 Tomato.a3</p>
          <ul className="flex gap-6 text-gray-500" aria-label="Social">
            {SOCIAL.map(([label, Icon, href]) => (
              <li key={label}>
                <a href={href} aria-label={label} className="hover:text-ink"><Icon className="size-6" /></a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
