import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export function SiteNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 text-sm font-medium">
          <span
            className="block h-2.5 w-2.5 rounded-full bg-primary"
            aria-hidden
          />
          <span className="tracking-tight">Tomato Live</span>
          <span className="ml-1 rounded border border-border px-1.5 py-[1px] text-[10px] uppercase tracking-wider text-muted-foreground">
            v0
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
          <Link href="#product" className="hover:text-foreground transition">
            Product
          </Link>
          <Link href="/rider" className="hover:text-foreground transition">
            For riders
          </Link>
          <Link href="/docs" className="hover:text-foreground transition">
            API
          </Link>
          <Link
            href="https://github.com/Anas-github-acc/Tomato.a3"
            className="hover:text-foreground transition"
          >
            GitHub
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "hidden text-muted-foreground hover:text-foreground sm:inline-flex"
            )}
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "hidden sm:inline-flex"
            )}
          >
            Sign up
          </Link>
          <Link
            href="/order/demo"
            className={buttonVariants({ size: "sm" })}
          >
            See a live order
          </Link>
        </div>
      </div>
    </header>
  );
}
