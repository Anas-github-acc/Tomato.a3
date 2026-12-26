import Link from "next/link";
import { Cell, Grid } from "@/components/layout/grid";
import { Restaurant } from "@/components/brand/restaurant";
import { House } from "@/components/brand/house";

const GLOW = [
  "radial-gradient(circle at 15% 30%, rgb(147 197 253 / .11), transparent 55%)",
  "radial-gradient(circle at 85% 20%, rgb(253 186 140 / .12), transparent 55%)",
  "radial-gradient(circle at 35% 90%, rgb(249 168 212 / .08), transparent 55%)",
  "radial-gradient(circle at 80% 85%, rgb(134 239 172 / .08), transparent 55%)",
  "radial-gradient(circle at 25% 60%, rgb(196 181 253 / .09), transparent 60%)",
].join(",");

export function Manifesto() {
  return (
    <Grid id="manifesto" className="h-[620px]">
      <span aria-hidden className="absolute inset-x-0 top-[109px] h-px bg-light-grey" />
      <Link
        href="#manifesto"
        className="absolute top-10 left-1/2 z-30 w-[calc(100%-32px)] max-w-[576px] -translate-x-1/2 overflow-hidden rounded-[14px] border border-light-grey bg-white p-6 text-center hover:border-gray-200"
      >
        <span aria-hidden className="drift absolute -inset-6" style={{ backgroundImage: GLOW }} />
        <span className="relative block font-mono text-xs font-medium tracking-[0.6px] text-dark-grey uppercase">Manifesto</span>
        <h3 className="text-manifesto relative mt-2">Own your dispatch, or let platforms own you.</h3>
        <span className="relative mt-3 inline-block text-sm font-medium text-dark-grey underline decoration-stone-300 underline-offset-4">
          Read the Delivery Autonomy manifesto →
        </span>
      </Link>
      <Cell col={1} row={1} className="h-[620px]">
        <Restaurant className="absolute bottom-0 left-4 size-44 text-ink md:left-[61px]" />
      </Cell>
      <Cell col={3} row={1} className="hidden h-[620px] md:block">
        <House className="absolute right-12 bottom-0 size-44 text-ink" />
      </Cell>
    </Grid>
  );
}
