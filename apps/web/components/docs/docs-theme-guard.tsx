"use client";

import { Moon, Sun } from "lucide-react";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export type DocsTheme = "light" | "dark";

const STORAGE_KEY = "tomato-docs-theme";
const GITHUB_REPO_URL = "https://github.com/Anas-github-acc/Tomato.a3";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): DocsTheme {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function getServerSnapshot(): DocsTheme {
  return "light";
}

function writeTheme(next: DocsTheme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage failures in restricted browsing contexts.
  }
  for (const listener of listeners) {
    listener();
  }
}

interface DocsThemeContextValue {
  theme: DocsTheme;
  setTheme: (next: DocsTheme) => void;
  toggleTheme: () => void;
}

const DocsThemeContext = createContext<DocsThemeContextValue>({
  theme: "light",
  setTheme: writeTheme,
  toggleTheme: () => writeTheme(getSnapshot() === "dark" ? "light" : "dark"),
});

/**
 * Manages Light/Dark theme strictly inside /docs (defaulting to light)
 * without injecting next-themes inline <script> tags, and restores light mode
 * on <html> when navigating back to the main site.
 */
export function DocsThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useLayoutEffect(() => {
    const html = document.documentElement;
    if (theme === "dark") {
      html.classList.remove("light");
      html.classList.add("dark");
      html.style.colorScheme = "dark";
    } else {
      html.classList.remove("dark");
      html.classList.add("light");
      html.style.colorScheme = "light";
    }

    return () => {
      html.classList.remove("dark");
      html.classList.add("light");
      html.style.colorScheme = "light";
    };
  }, [theme]);

  const setTheme = (next: DocsTheme) => {
    const apply = () => writeTheme(next);
    if (typeof document !== "undefined" && "startViewTransition" in document) {
      (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(apply);
    } else {
      apply();
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <DocsThemeContext value={{ theme, setTheme, toggleTheme }}>
      <div
        className={cn(
          theme === "dark" && "dark",
          "flex min-h-screen flex-col bg-background text-foreground",
        )}
      >
        {children}
      </div>
    </DocsThemeContext>
  );
}

const noopSubscribe = () => () => {};

/**
 * Compact Light/Dark pill toggle for /docs.
 */
export function DocsThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useContext(DocsThemeContext);
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const active = mounted ? theme : "light";

  return (
    <div
      data-theme-toggle=""
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-card/90 p-0.5 shadow-2xs backdrop-blur-sm",
        className,
      )}
    >
      <button
        type="button"
        aria-label="Light theme"
        aria-pressed={active === "light"}
        onClick={() => setTheme("light")}
        className={cn(
          "inline-flex size-6.5 cursor-pointer items-center justify-center rounded-full transition-colors",
          active === "light"
            ? "bg-accent text-accent-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Sun className="size-3.5" />
      </button>
      <button
        type="button"
        aria-label="Dark theme"
        aria-pressed={active === "dark"}
        onClick={() => setTheme("dark")}
        className={cn(
          "inline-flex size-6.5 cursor-pointer items-center justify-center rounded-full transition-colors",
          active === "dark"
            ? "bg-accent text-accent-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Moon className="size-3.5" />
      </button>
    </div>
  );
}

/**
 * Top-right GitHub link + theme toggle pair so /docs stays navbar-free on desktop.
 */
export function DocsTopRightControls({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="GitHub repository"
        className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-card/90 text-muted-foreground shadow-2xs backdrop-blur-sm transition-colors hover:bg-accent hover:text-foreground"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
          <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </svg>
      </a>
      <DocsThemeToggle />
    </div>
  );
}
