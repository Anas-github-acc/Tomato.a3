"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Loader2, Mail, User, Bike } from "lucide-react";
import { AuthError, landingPathFor, login, register, type Role } from "@/lib/auth/client";

export type AuthField = "name" | "email" | "password" | "role";

interface Props {
  mode: "signin" | "signup";
  fields: AuthField[];
  submitLabel: string;
  afterSubmit?: (opts: { role: Role }) => void;
  footer?: ReactNode;
}

function safeNext(): string | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("next");
  if (!raw) return null;
  // Only allow same-origin relative paths; reject protocol-relative and absolute URLs.
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

export function AuthForm({ mode, fields, submitLabel, afterSubmit }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<Role>("customer");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();

    setLoading(true);
    try {
      const session =
        mode === "signup"
          ? await register({ name, email, password, role })
          : await login({ email, password });
      if (afterSubmit) afterSubmit({ role: session.user.role });
      else window.location.href = safeNext() ?? landingPathFor(session.user.role);
    } catch (err) {
      if (err instanceof AuthError) setError(err.message);
      else setError("Unexpected error. Try again.");
      setLoading(false);
    }
  };

  const showRole = mode === "signup" && fields.includes("role");

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled
          title="Social sign-in coming soon"
          className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground/60 opacity-70"
        >
          <GithubIcon />
          GitHub
        </button>
        <button
          type="button"
          disabled
          title="Social sign-in coming soon"
          className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground/60 opacity-70"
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
          hint={mode === "signup" ? "At least 8 characters" : undefined}
        />
      )}

      {showRole && (
        <div className="space-y-2">
          <span className="text-xs font-medium text-foreground">I am a</span>
          <div className="grid grid-cols-2 gap-2">
            <RoleTile
              active={role === "customer"}
              onClick={() => setRole("customer")}
              icon={<User className="h-4 w-4" />}
              title="Customer"
              subtitle="Order & track"
            />
            <RoleTile
              active={role === "rider"}
              onClick={() => setRole("rider")}
              icon={<Bike className="h-4 w-4" />}
              title="Rider"
              subtitle="Deliver orders"
            />
          </div>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="group inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-80"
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
        {mode === "signup"
          ? "By creating an account you agree to our terms."
          : "Your session stays on this device."}
      </p>
    </form>
  );
}

function RoleTile({
  active,
  onClick,
  icon,
  title,
  subtitle,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        "flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition " +
        (active
          ? "border-foreground bg-foreground/5"
          : "border-border bg-background hover:border-border-strong")
      }
    >
      <span
        className={
          "flex h-8 w-8 items-center justify-center rounded-md " +
          (active ? "bg-foreground text-background" : "bg-muted text-foreground")
        }
      >
        {icon}
      </span>
      <span className="flex flex-col">
        <span className="text-sm font-medium text-foreground">{title}</span>
        <span className="text-[11px] text-muted-foreground">{subtitle}</span>
      </span>
    </button>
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
}: {
  id: string;
  label: string;
  type: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  hint?: string;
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
