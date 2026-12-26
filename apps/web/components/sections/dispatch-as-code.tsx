import { SquareTerminal } from "lucide-react";
import { Cell, Grid } from "@/components/layout/grid";
import { REPORT_URL } from "@/lib/github";

const STEPS: [string, string][] = [
  ["# how an order finds its rider", ""],
  ["on ", "order ready"],
  ["  XADD ", "dispatch:ready"],
  ["  cell  = ", "h3(pickup, res 9)"],
  ["  near  = ", "riders in cells around it, 3 km"],
  ["  free  = ", "near, online, with spare capacity"],
  ["  sort  ", "free by distance"],
  ["  offer ", "nearest rider, 30s, one live offer"],
  ["on ", "accept"],
  ["  assign ", "only if order is still unclaimed"],
  ["  reserve ", "rider load, atomically in Redis"],
  ["  publish ", "to the customer's live stream"],
];

const BULLETS = [
  ["H3 hex index.", "Riders are filed by hex cell, so a search only reads the neighbourhood around the kitchen."],
  ["Atomic claim.", "Orders queue on Redis Streams. A conditional Postgres update lets exactly one rider win each one."],
  ["SSE fanout.", "Status, rider position and arrival time reach the customer over one open connection."],
];

const STATS = [
  ["0", "double-assignments"],
  ["274/300", "delivered"],
  ["18.6s", "average assign"],
];

export function DispatchAsCode() {
  return (
    <>
      <Grid lines="frame" id="engine">
        <Cell span={3} className="!bg-transparent">
          <div className="relative flex translate-y-1/2 items-center">
            <span className="w-10 border-t border-dashed border-gray-500" />
            <span className="text-mono-eyebrow flex items-center gap-3 bg-cream px-3 text-ink">
              <SquareTerminal className="size-5" />
              Dispatch Engine
            </span>
          </div>
        </Cell>
      </Grid>
      <div className="relative z-0">
        <Grid lines="frame">
          <Cell span={3}>
            <div className="border-x border-b border-dashed border-gray-500">
              <div className="grid lg:grid-cols-[3fr_2fr]">
                <div className="px-6 py-[104px] md:pl-14">
                  <h2 className="text-h2 !font-extrabold">Dispatch, explained.</h2>
                  <p className="text-lead mt-10">
                    No magic. Here is every decision between &ldquo;food is ready&rdquo; and &ldquo;rider is on the way&rdquo;.
                  </p>
                </div>
                <div className="self-center p-6 lg:p-7">
                  <div className="overflow-hidden rounded-lg bg-ink p-4 font-mono">
                    <div className="flex gap-1.5" aria-hidden>
                      {[0, 1, 2].map((i) => <span key={i} className="size-2 rounded-full bg-white/25" />)}
                    </div>
                    <pre className="mt-4 overflow-x-auto px-3 pb-2 text-[11px] leading-[17px] text-white/60">
                      {STEPS.map(([key, value], i) => (
                        <div key={key + value}>
                          {key}
                          <b className="text-white">{value}</b>
                          {i === STEPS.length - 1 && <span className="blink ml-px inline-block h-3 w-1.5 bg-white align-middle" />}
                        </div>
                      ))}
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </Cell>
        </Grid>

        <Grid>
          {BULLETS.map(([lead, text], i) => (
            <Cell key={lead} col={i + 1} row={1} className="px-6 pt-10 pb-11 max-md:![grid-row:auto] md:px-14">
              <p className="text-feature"><b>{lead}</b> {text}</p>
            </Cell>
          ))}
        </Grid>

        <Grid lines="frame">
          <Cell span={3}>
            <dl className="grid divide-y divide-dashed divide-gray-500 border border-dashed border-gray-500 md:grid-cols-3 md:divide-x md:divide-y-0">
              {STATS.map(([value, label]) => (
                <div key={label} className="flex flex-col px-6 py-12 md:pl-14">
                  <dt className="order-2 mt-1 font-mono text-sm text-dark-grey uppercase">{label}</dt>
                  <dd className="text-stat">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="pt-4 text-right text-sm text-dark-grey">
              <a href={REPORT_URL} target="_blank" rel="noreferrer" className="hover:underline">From a 300-order simulated run →</a>
            </p>
          </Cell>
        </Grid>
      </div>
    </>
  );
}
