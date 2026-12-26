import type { Metadata } from "next";
import { SiteNav } from "@/components/site-nav";
import { RiderView } from "@/components/rider/rider-view";

export const metadata: Metadata = {
  title: "Tomato Live · Rider",
  description:
    "Go online with Tomato Rider to receive H3 proximity dispatch offers, accept deliveries, and stream live route updates.",
  alternates: { canonical: "/rider" },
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
