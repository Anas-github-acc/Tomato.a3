import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

const TRACKS = {
  1: "",
  3: "md:grid-cols-[repeat(3,1px_minmax(0,1fr))_1px]",
  6: "md:grid-cols-[repeat(6,1px_minmax(0,1fr))_1px]",
} as const;

/** The ruled frame: 1320px, explicit 1px tracks painted as hairlines. */
export function Grid({
  cols = 3,
  lines = "all",
  line = "bg-light-grey",
  frameLine = line,
  skip = [],
  className,
  children,
  id,
}: {
  cols?: keyof typeof TRACKS;
  lines?: "all" | "frame";
  line?: string;
  frameLine?: string;
  /** Interior line indexes to leave out, e.g. where a cell already draws a dashed edge. */
  skip?: number[];
  className?: string;
  children?: ReactNode;
  id?: string;
}) {
  return (
    <div
      id={id}
      className={cn(
        "relative mx-auto grid w-[calc(100%-32px)] max-w-[1320px] scroll-mt-20 grid-cols-[1px_minmax(0,1fr)_1px] content-start",
        TRACKS[cols],
        className,
      )}
    >
      {Array.from({ length: cols + 1 }, (_, i) => {
        const outer = i === 0 || i === cols;
        if (!outer && (lines === "frame" || skip.includes(i))) return null;
        return (
          <span
            key={i}
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-y-0 w-px md:[grid-column:var(--track)]",
              outer ? frameLine : line,
              i === 0 ? "[grid-column:1]" : i === cols ? "[grid-column:3]" : "hidden md:block",
            )}
            style={{ "--track": i * 2 + 1 } as CSSProperties}
          />
        );
      })}
      {children}
    </div>
  );
}

/** A content cell. `col` and `span` count content columns, not tracks. */
export function Cell({
  col = 1,
  span = 1,
  row,
  className,
  children,
}: {
  col?: number;
  span?: number;
  row?: number;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn("relative min-w-0 [grid-column:2] md:[grid-column:var(--col)] md:[grid-row:var(--row)]", className)}
      style={{ "--col": `${col * 2} / span ${span * 2 - 1}`, "--row": row ?? "auto" } as CSSProperties}
    >
      {children}
    </div>
  );
}
