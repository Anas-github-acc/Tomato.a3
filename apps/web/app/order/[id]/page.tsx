import type { Metadata } from "next";
import { SiteNav } from "@/components/site-nav";
import { OrderView } from "@/components/order/order-view";

// Dynamic per-request (user-specific order data), so opt out of prerender.
export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Tomato · Live Order #${id}`,
    description: "Follow live rider coordinates, delivery ETA, and real-time order updates on Tomato.",
    alternates: { canonical: `/order/${id}` },
    robots: id === "demo" ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <SiteNav />
      <OrderView id={id} />
    </>
  );
}
