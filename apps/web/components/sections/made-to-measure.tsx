import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Cell, Grid } from "@/components/layout/grid";

export function MadeToMeasure() {
  return (
    <Grid cols={1} className="pt-14">
      <Cell className="-mx-px grid bg-ink lg:grid-cols-[2fr_1fr]">
        <div className="p-10">
          <p className="text-upper text-white/50">Dispatch infrastructure, made-to-measure</p>
          <h3 className="text-band mt-5 text-white">
            Live in thirty days.
            <br />
            <span className="text-white/50">Code is yours.</span>
          </h3>
          <p className="mt-4 text-[15px] leading-6 text-white/70">Fixed one-month window. Engineering fees rebate as credits after launch.</p>
          <ul className="text-upper mt-4 flex flex-wrap gap-6 text-white/60">
            {["30-day go-live", "100% rebated fees", "Cancel before go-live"].map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <span className="size-1 rounded-full bg-white/40" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link href="/signup" className="btn !h-10 bg-white text-black shadow-[0_1px_2px_rgba(0,0,0,.05)] hover:opacity-90">
              See the made-to-measure path <ArrowRight className="size-4" />
            </Link>
            <Link href="/signup" className="text-upper text-white/60 hover:text-white">Book a 30-min intro</Link>
          </div>
        </div>
        <figure className="border-t border-dashed border-white/20 p-10 lg:border-t-0 lg:border-l">
          <span className="text-4xl font-bold text-white/40">“</span>
          <blockquote className="text-quote text-white/90">
            You and your team have been outstanding! We really appreciate the help through the process and your willingness to include as many engineers as needed.
          </blockquote>
          <figcaption className="mt-4 text-right text-sm text-white/80">
            <b className="text-white">Vikram Sethi</b>, CTO <b className="ml-2 text-white">✚ biryani bros</b>
          </figcaption>
        </figure>
      </Cell>
    </Grid>
  );
}
