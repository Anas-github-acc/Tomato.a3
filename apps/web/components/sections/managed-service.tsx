import { Bike, Code, Database, Server, ShieldCheck } from "lucide-react";
import { Cell, Grid } from "@/components/layout/grid";
import { REPO_URL } from "@/lib/github";

const FEATURES = [
  [Server, "Terraform-provisioned AWS.", "ECS Fargate, ALB and ElastiCache, all described in infra/terraform."],
  [Database, "Your data stays yours.", "Your Postgres, your Redis, your AWS account. No delivery platform in the middle."],
  [ShieldCheck, "Payments you can trust.", "HMAC-verified, replay-safe payment webhook. Retried orders are not created twice."],
  [Code, "Public code.", "Read it, run it, see exactly how it works."],
] as const;

export function ManagedService() {
  return (
    <Grid>
      <Cell col={1} row={1}>
        <div className="sticky top-32 flex flex-col items-start gap-4 p-8">
          <p className="flex items-center gap-2 font-mono text-sm font-medium text-dark-grey">
            <Bike className="size-[18px]" />
            Run it yourself
          </p>
          <h2 className="text-h2">
            Your stack.
            <br />
            Your servers.
          </h2>
          <p className="text-lead mt-8">
            The API, the web app and the infrastructure code live in one repo. Deploy it to your own accounts and change what you need.
          </p>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-primary mt-8">Browse the repo</a>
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

        <h3 className="text-h3 border-b border-light-grey px-10 pt-10 pb-8">Tested: 300 orders, 100 simulated riders</h3>
        <dl className="grid divide-y divide-light-grey md:grid-cols-3 md:divide-x md:divide-y-0">
          {[
            ["Double-assignments", "0", "across 300 orders"],
            ["Average assign", "18.6S", "order to rider"],
            ["Request errors", "0", "during the run"],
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
