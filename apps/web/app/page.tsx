import { SiteNav } from "@/components/site-nav";
import { Hero } from "@/components/hero";
import { Features } from "@/components/sections/features";
import { Stats } from "@/components/sections/stats";
import { Walkthrough } from "@/components/sections/walkthrough";
import { CtaFooter } from "@/components/sections/cta-footer";

export default function Home() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />
        <Features />
        <Stats />
        <Walkthrough />
        <CtaFooter />
      </main>
    </>
  );
}
