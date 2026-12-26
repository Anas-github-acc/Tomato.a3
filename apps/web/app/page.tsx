import { SiteNav } from "@/components/site-nav";
import { Hero } from "@/components/hero";
import { Grid } from "@/components/layout/grid";
import { LogoStrip } from "@/components/sections/logo-strip";
import { FeatureTabs } from "@/components/sections/feature-tabs";
import { TarotCards } from "@/components/sections/tarot-cards";
import { Manifesto } from "@/components/sections/manifesto";
import { ManagedService } from "@/components/sections/managed-service";
import { CaseStudies } from "@/components/sections/case-studies";
import { Community } from "@/components/sections/community";
import { DispatchAsCode } from "@/components/sections/dispatch-as-code";
import { ComposableApi } from "@/components/sections/composable-api";
import { MadeToMeasure } from "@/components/sections/made-to-measure";
import { FadeOut } from "@/components/sections/fade-out";
import { Footer } from "@/components/sections/footer";
import { ScrollJourney } from "@/components/scroll-journey";

export default function Home() {
  return (
    <>
      <SiteNav />
      <main className="relative">
        <Grid cols={1} className="-mt-[79px] h-[79px]" />
        <Hero />
        <LogoStrip />
        <FeatureTabs />
        <TarotCards />
        <Manifesto />
        <ManagedService />
        <CaseStudies />
        <Community />
        <DispatchAsCode />
        <ComposableApi />
        <MadeToMeasure />
        <FadeOut />
      </main>
      <Footer />
      <ScrollJourney />
    </>
  );
}
