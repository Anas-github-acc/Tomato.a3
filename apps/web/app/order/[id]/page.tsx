import { SiteNav } from "@/components/site-nav";
import { OrderView } from "@/components/order/order-view";

// Dynamic per-request (user-specific order data), so opt out of prerender.
export const instant = false;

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
