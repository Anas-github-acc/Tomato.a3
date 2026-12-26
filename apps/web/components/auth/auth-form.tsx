"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Mail } from "lucide-react";

export type AuthField = "name" | "email" | "password";

interface Props {
  mode: "signin" | "signup";
  fields: AuthField[];
  submitLabel: string;
  afterSubmit?: () => void;
  footer?: ReactNode;
}

export function AuthForm({ mode, fields, submitLabel, afterSubmit }: Props) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    // Demo: no backend behind this. Simulate a round-trip then redirect to /order/demo.
    window.setTimeout(() => {
      setLoading(false);
      if (afterSubmit) afterSubmit();
      else window.location.href = "/order/demo";
    }, 700);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground transition hover:border-border-strong"
        >
          <GithubIcon />
          GitHub
        </button>
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground transition hover:border-border-strong"
        >
          <Mail className="h-4 w-4" />
          Google
        </button>
      </div>

      <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or with email
        <span className="h-px flex-1 bg-border" />
      </div>

      {fields.includes("name") && (
        <Field
          id="name"
          label="Name"
          type="text"
          autoComplete="name"
          placeholder="Marcos Vieira"
          required
        />
      )}

      <Field
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@tomato.live"
        required
      />

      {fields.includes("password") && (
        <Field
          id="password"
          label={mode === "signup" ? "Create password" : "Password"}
          type="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          placeholder="••••••••"
          required
          minLength={mode === "signup" ? 8 : undefined}
          hint={
            mode === "signup" ? "At least 8 characters" : undefined
          }
          trailing={
            mode === "signin" ? (
              <Link
                href="/forgot"
                className="text-[11px] text-muted-foreground hover:text-foreground"
              >
                Forgot?
              </Link>
            ) : null
          }
        />
      )}

      {mode === "signup" && (
        <label className="flex items-start gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            required
            className="mt-0.5 h-3.5 w-3.5 rounded border-border bg-background accent-primary"
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
              privacy policy
            </Link>
            .
          </span>
        </label>
      )}

      <button
        type="submit"
        disabled={loading}
        className="group inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-[0_0_30px_oklch(0.667_0.2_29/0.35)] transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-80"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {mode === "signup" ? "Creating account…" : "Signing in…"}
          </>
        ) : (
          <>
            {submitLabel}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </>
        )}
      </button>

      <p className="text-center text-[11px] text-muted-foreground">
        Demo app · no credentials are sent anywhere
      </p>
    </form>
  );
}

function GithubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      aria-hidden
      fill="currentColor"
    >
      <path d="M12 .5C5.73.5.75 5.48.75 11.75c0 4.96 3.22 9.17 7.68 10.66.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.31-1.26-1.66-1.26-1.66-1.03-.7.08-.69.08-.69 1.14.08 1.74 1.17 1.74 1.17 1.02 1.74 2.66 1.24 3.31.95.1-.74.4-1.24.72-1.52-2.5-.28-5.12-1.25-5.12-5.56 0-1.23.44-2.24 1.17-3.03-.12-.29-.51-1.45.11-3.02 0 0 .95-.3 3.11 1.16a10.7 10.7 0 0 1 5.67 0c2.16-1.46 3.11-1.16 3.11-1.16.62 1.57.23 2.73.11 3.02.73.79 1.17 1.8 1.17 3.03 0 4.32-2.62 5.27-5.13 5.55.41.35.78 1.03.78 2.08v3.08c0 .3.21.65.78.54 4.46-1.49 7.68-5.7 7.68-10.66C23.25 5.48 18.27.5 12 .5z" />
    </svg>
  );
}

function Field({
  id,
  label,
  type,
  placeholder,
  autoComplete,
  required,
  minLength,
  hint,
  trailing,
}: {
  id: string;
  label: string;
  type: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  hint?: string;
  trailing?: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="text-xs font-medium text-foreground"
        >
          {label}
        </label>
        {trailing}
      </div>
      <input
        id={id}
        name={id}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
