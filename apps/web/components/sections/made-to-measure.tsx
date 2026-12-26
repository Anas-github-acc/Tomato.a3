import { ArrowRight } from "lucide-react";
import { Cell, Grid } from "@/components/layout/grid";
import { REPO_URL, REPORT_URL } from "@/lib/github";

export function MadeToMeasure() {
  return (
    <Grid cols={1} className="pt-14">
      <Cell className="-mx-px bg-ink p-10">
        <p className="text-upper text-white/50">Public repository</p>
        <h3 className="text-band mt-5 text-white">
          Public code.
          <br />
          <span className="text-white/50">Run it today.</span>
        </h3>
        <ul className="text-upper mt-4 flex flex-wrap gap-6 text-white/60">
          {["No analytics SDKs", "API ships as one Docker image", "Terraform included"].map((item) => (
            <li key={item} className="flex items-center gap-1.5">
              <span className="size-1 rounded-full bg-white/40" />
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn !h-10 bg-white text-black shadow-[0_1px_2px_rgba(0,0,0,.05)] hover:opacity-90">
            View on GitHub <ArrowRight className="size-4" />
          </a>
          <a href={REPORT_URL} target="_blank" rel="noreferrer" className="text-upper text-white/60 hover:text-white">Read TEST_REPORT.md →</a>
        </div>
      </Cell>
    </Grid>
  );
}
