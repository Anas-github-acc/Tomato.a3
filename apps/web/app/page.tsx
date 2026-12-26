import { SiteNav } from "@/components/site-nav";
import { Hero } from "@/components/hero";
import { BuiltWith } from "@/components/sections/built-with";
import { Features } from "@/components/sections/features";
import { MetricRow } from "@/components/sections/metric-row";
import { Promise } from "@/components/sections/promise";
import { CtaFooter } from "@/components/sections/cta-footer";
import { ScrollJourney } from "@/components/scroll-journey";

export default function Home() {
  return (
    <>
      <SiteNav />
      <main className="relative">
        <Hero />
        <BuiltWith />
        <Features />
        <MetricRow />
        <Promise />
        <CtaFooter />
        <ScrollJourney />
      </main>
    </>
  );
}
