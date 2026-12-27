import type { FC } from "react";

interface ApiEndpointProps {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  auth?: string;
  summary?: string;
}

const METHOD_STYLES: Record<ApiEndpointProps["method"], string> = {
  GET: "border-emerald-700/25 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  POST: "border-amber-600/25 bg-amber-400/20 text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200",
  PUT: "border-border bg-secondary text-foreground",
  PATCH: "border-border bg-secondary text-foreground",
  DELETE: "border-destructive/30 bg-destructive/10 text-destructive",
};

export const ApiEndpoint: FC<ApiEndpointProps> = ({ method, path, auth, summary }) => (
  <div className="not-prose my-4 rounded-sm border border-border bg-card px-4 py-3">
    <div className="flex flex-wrap items-center gap-2.5">
      <span
        className={`rounded-sm border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider ${METHOD_STYLES[method]}`}
      >
        {method}
      </span>
      <code className="font-mono text-sm font-medium text-foreground">{path}</code>
      {auth && (
        <span className="ml-auto rounded-sm border border-border bg-muted px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {auth}
        </span>
      )}
    </div>
    {summary && <p className="mt-2 text-sm text-muted-foreground">{summary}</p>}
  </div>
);
