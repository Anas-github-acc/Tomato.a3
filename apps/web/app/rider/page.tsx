import { SiteNav } from "@/components/site-nav";
import { RiderView } from "@/components/rider/rider-view";

export const metadata = {
  title: "Tomato Live · Rider",
};

export const instant = false;

export default function RiderPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <RiderView />
    </div>
  );
}
