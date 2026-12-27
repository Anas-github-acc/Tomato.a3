import Link from "next/link";
import type { ReactNode } from "react";
import { AuthBackground } from "@/components/auth/auth-background";

interface Props {
  title: ReactNode;
  subtitle: string;
  footerPrompt: string;
  footerLinkText: string;
  footerLinkHref: string;
  children: ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  footerPrompt,
  footerLinkText,
  footerLinkHref,
  children,
}: Props) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-cream">
      <AuthBackground />

      <div className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
        <div className="mb-8">
          <h1 className="font-display text-5xl leading-[0.98] text-foreground sm:text-6xl">
            {title}
          </h1>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            {subtitle}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-background p-7">
          {children}
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {footerPrompt}{" "}
          <Link
            href={footerLinkHref}
            className="font-medium text-foreground underline underline-offset-4 decoration-foreground/60 hover:decoration-foreground"
          >
            {footerLinkText}
          </Link>
        </p>
      </div>
    </div>
  );
}
