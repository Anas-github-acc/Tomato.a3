import { SiteNav } from "@/components/site-nav";
import { Hero } from "@/components/hero";
import { Grid } from "@/components/layout/grid";
import { SimRuns } from "@/components/sections/sim-runs";
import { H3Dispatch } from "@/components/sections/h3-dispatch";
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
import { VoiceAssistant } from "@/components/assistant/voice-assistant";
import { REPO_URL } from "@/lib/github";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
    },
    {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/Tomato_icon_red.png`,
      sameAs: [REPO_URL],
    },
    {
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description: SITE_DESCRIPTION,
      url: SITE_URL,
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <SiteNav />
      <main className="relative">
        <Grid cols={1} className="-mt-[79px] h-[79px]" />
        <Hero />
        <LogoStrip />
        <SimRuns />
        <H3Dispatch />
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
      <VoiceAssistant />
    </>
  );
}
