import type { ReactNode } from "react";
import { Cell, Grid } from "@/components/layout/grid";
import { TechGrid } from "@/components/layout/tech-grid";
import { fileUrl } from "@/lib/github";

/* Zig-zag outline: each cell draws only its own dashed edges. */
const DASH = "border-dashed border-gray-500";

export function ComposableApi() {
  return (
    <Grid id="api">
      <Cell col={1} row={1} className={`border-b border-l px-6 pt-10 pb-12 md:pr-8 md:pl-14 ${DASH}`}>
        <h2 className="text-h2">A compact API you can read in one sitting</h2>
        <p className="text-lead mt-16">
          Orders, rider locations, live tracking, payments and support, all described in one OpenAPI spec. A compact surface, easy to build on.
        </p>
      </Cell>

      <Cell col={2} row={1} className={`md:![grid-row:1/span_2] md:border-b md:border-l ${DASH}`}>
        <Routes />
        <Copy>
          <p><b>OpenAPI-defined routes.</b> 16 documented paths, from sign-in to live tracking.</p>
          <a href={fileUrl("apps/api/docs/openapi.yaml")} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm text-dark-grey">Read the spec →</a>
        </Copy>
      </Cell>

      <Cell col={3} row={1} className={`md:![grid-row:1/span_2] md:border-b ${DASH}`}>
        <CodeWindows />
        <Copy>
          <p><b>Typed TypeScript client.</b> Generated from the spec, so a wrong field fails at build time.</p>
          <p className="mt-4"><b>Signed payments.</b> The payment webhook is HMAC-verified and safe to replay.</p>
        </Copy>
      </Cell>

      <Cell col={1} row={2} className="max-md:![grid-row:auto]">
        <HexGrid />
      </Cell>

      <Cell col={1} row={3} className={`border-b max-md:![grid-row:auto] ${DASH}`}>
        <Copy><p><b>Search smarter.</b> Riders are indexed by H3 hex cell, so nearby lookups stay small.</p></Copy>
      </Cell>
      <Cell col={2} row={3} className={`border-b max-md:![grid-row:auto] ${DASH}`}>
        <Copy><p><b>Plain HTTP and SSE.</b> Any client that speaks them can place an order and follow it.</p></Copy>
      </Cell>
      <Cell col={3} row={3} className={`flex items-center border-r border-b px-8 py-10 max-md:![grid-row:auto] ${DASH}`}>
        <TechGrid />
      </Cell>
    </Grid>
  );
}

function Copy({ children }: { children: ReactNode }) {
  return <div className="text-feature px-8 py-12">{children}</div>;
}

function Routes() {
  const routes = [
    ["POST", "/api/auth/login"],
    ["POST", "/api/orders"],
    ["GET", "/api/orders/{id}"],
    ["POST", "/api/orders/{id}/status"],
    ["GET", "/api/orders/{id}/track"],
    ["POST", "/api/riders/{id}/location"],
    ["POST", "/api/payments/webhook"],
    ["POST", "/api/support/ask"],
  ];
  return (
    <ul className="mx-auto h-[345px] w-full max-w-[300px] pt-10 font-mono text-[11px] text-ink">
      {routes.map(([method, path]) => (
        <li key={path} className="mt-1.5 flex items-center gap-3 rounded-full border border-dashed border-gray-500 bg-dirty-cream px-3 py-1">
          <b className="w-8">{method}</b>
          {path}
        </li>
      ))}
    </ul>
  );
}

function CodeWindows() {
  return (
    <div className="relative mx-auto h-[345px] w-full max-w-[390px] font-mono text-[9px] leading-[11px]" aria-hidden>
      <pre className="absolute top-20 left-4 h-[172px] w-[248px] rounded-lg bg-ink p-5 pt-8 text-white/70">{`const { data } = await api.GET(
  "/api/orders/{id}",
  {
    params: {
      path: { id },
    },
  },
);`}</pre>
      <pre className="absolute top-[196px] right-4 h-[114px] w-[228px] rounded-lg border border-half-grey bg-dirty-cream p-4 pt-9 text-ink">
        <span className="absolute top-3 right-4 rounded bg-half-grey px-2">/api/payments/webhook</span>
        {`X-Signature:
  t=<unix time>,
  v1=<HMAC-SHA256>`}
      </pre>
    </div>
  );
}

/** A ring of hex cells around the pickup, the way the rider search walks them. */
function HexGrid() {
  const cells = [[100, 100], [134.6, 100], [65.4, 100], [117.3, 70], [82.7, 70], [117.3, 130], [82.7, 130]];
  return (
    <svg viewBox="0 0 200 200" className="mx-auto block size-[200px] py-2 text-ink" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-label="H3 hex cells around a pickup">
      {cells.map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x} ${y - 20}l17.3 10v20l-17.3 10-17.3-10v-20z`} />
      ))}
      <circle cx="100" cy="100" r="7" fill="currentColor" />
      <circle cx="134.6" cy="96" r="4" />
      <circle cx="82.7" cy="70" r="4" />
      <circle cx="117.3" cy="134" r="4" />
    </svg>
  );
}
