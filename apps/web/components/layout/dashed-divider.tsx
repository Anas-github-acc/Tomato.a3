import { cn } from "@/lib/utils";

export function DashedDivider({ className }: { className?: string }) {
  return <div aria-hidden className={cn("h-px border-t border-dashed border-light-grey", className)} />;
}
