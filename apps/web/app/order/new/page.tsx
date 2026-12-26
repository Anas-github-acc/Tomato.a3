import { redirect } from "next/navigation";

export default function OrderNewPage() {
  // For now, the "new order" flow isn't built yet — route users to the demo.
  redirect("/order/demo");
}
