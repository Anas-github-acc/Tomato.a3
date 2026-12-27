import type { Metadata } from "next";
import { SiteNav } from "@/components/site-nav";
import { CreateOrderForm } from "@/components/order/create-form";

// Per-user page, so opt out of prerender.
export const instant = false;

export const metadata: Metadata = {
  title: "Tomato · Place an order",
  description: "Place a food delivery order on Tomato and follow it live to your door.",
  alternates: { canonical: "/order/new" },
  robots: { index: false, follow: true },
};

export default function OrderNewPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <main className="flex-1 bg-muted">
        <div className="mx-auto max-w-lg px-6 py-16">
          <div className="mb-8">
            <p className="text-mono-eyebrow mb-3 text-muted-foreground">New order</p>
            <h1 className="font-display text-5xl leading-[0.98] text-foreground">Place an order.</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Fill in the details, then follow your rider live.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-background p-7">
            <CreateOrderForm />
          </div>
        </div>
      </main>
    </div>
  );
}
