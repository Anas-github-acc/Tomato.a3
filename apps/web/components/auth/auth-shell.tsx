import Link from "next/link";
import type { ReactNode } from "react";

interface Props {
  eyebrow: string;
  title: ReactNode;
  subtitle: string;
  footerPrompt: string;
  footerLinkText: string;
  footerLinkHref: string;
  children: ReactNode;
}

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  footerPrompt,
  footerLinkText,
  footerLinkHref,
  children,
}: Props) {
  return (
    <div className="relative min-h-[calc(100dvh-56px)] overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-hairline" />
      <div className="pointer-events-none absolute inset-0 bg-warm-glow" />
      <div className="pointer-events-none absolute inset-0 bg-noise opacity-60" />

      <div className="relative mx-auto flex min-h-[calc(100dvh-56px)] max-w-md flex-col justify-center px-6 py-16">
        <Link
          href="/"
          className="mb-10 inline-flex w-fit items-center gap-2 text-xs font-mono text-muted-foreground transition hover:text-foreground"
        >
          <span className="block h-2 w-2 rounded-full bg-primary" aria-hidden />
          Tomato Live
        </Link>

        <div className="mb-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card/40 px-3 py-1 text-[11px] font-mono uppercase tracking-wider text-muted-foreground backdrop-blur">
            <span className="live-dot" />
            {eyebrow}
          </div>
          <h1 className="font-display text-5xl leading-[0.98] text-foreground sm:text-6xl">
            {title}
          </h1>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            {subtitle}
          </p>
        </div>

        <div className="rounded-2xl border border-border-strong/40 bg-card/60 p-7 backdrop-blur-xl shadow-[0_20px_60px_oklch(0_0_0/0.3)]">
          {children}
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {footerPrompt}{" "}
          <Link
            href={footerLinkHref}
            className="font-medium text-foreground underline underline-offset-4 decoration-primary/60 hover:decoration-primary"
          >
            {footerLinkText}
          </Link>
        </p>
      </div>
    </div>
  );
}
