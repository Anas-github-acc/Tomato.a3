import Link from "next/link";
import type { ReactNode } from "react";
import { Flag } from "lucide-react";
import { Cell, Grid } from "@/components/layout/grid";
import { BlackBox } from "@/components/brand/tarot/iii";
import { CagedBird } from "@/components/brand/tarot/iv";
import { LoneRider } from "@/components/brand/tarot/v";
import { TomatoCall } from "@/components/brand/tarot/x";
import { TomatoEngraving } from "@/components/brand/tomato-engraving";
import { REPO_URL } from "@/lib/github";

const ART = { x: 24, y: 50, width: 190, height: 230, className: "text-ink" };

const CARDS = [
  {
    numeral: "III",
    title: ["You love", "black boxes"],
    back: "Some teams prefer software they can't see inside. That's fine. We're not that.",
    art: <BlackBox {...ART} />,
  },
  {
    numeral: "IV",
    title: ["You love vendor", "lock-in"],
    back: "If being stuck with one provider's roadmap feels good, you'll have a rough time here. The code is public and runs on your own accounts.",
    art: <CagedBird {...ART} />,
  },
  {
    numeral: "V",
    title: ["You want to build", "it from scratch"],
    back: "Totally doable. H3 indexing, Redis Streams queues, live tracking over SSE: all open tools. You'd just be rebuilding what's already in the repo.",
    art: <LoneRider {...ART} />,
  },
];

const FACE = "absolute inset-0 rounded-2xl [backface-visibility:hidden]";

export function TarotCards() {
  return (
    <div className="relative overflow-x-clip">
      <Grid id="pricing" className="relative pb-8">
        <Cell col={1} row={1} className="z-30 p-8">
          <p className="text-mono-eyebrow flex items-center gap-2 text-ink">
            <Flag className="size-[0.9em]" />
            Great for any complex delivery
          </p>
          <h2 className="text-h2 mt-4">
            But let&apos;s be honest —
            <br />
            not for everyone
          </h2>
          <p className="text-lead mt-10">
            Tomato is a <Link href="#community" className="underline underline-offset-4">delivery backend with public code</Link> for teams that want control and flexibility. More freedom, more power… and yes, a bit more responsibility and commitment. We might not be for you if:
          </p>
        </Cell>

        <Cell span={3} row={2} className="z-30 !bg-transparent">
          <ul className="flex snap-x gap-4 overflow-x-auto px-8 py-8 xl:justify-end xl:gap-12 xl:overflow-visible">
            {CARDS.map((card) => (
              <li key={card.numeral} tabIndex={0} className="group h-[357px] w-[238px] shrink-0 snap-start [perspective:1000px]">
                <div className="relative size-full transition-transform duration-700 [transform-style:preserve-3d] group-hover:[transform:rotateY(-180deg)] group-focus:[transform:rotateY(-180deg)]">
                  <Face numeral={card.numeral} className={FACE}>
                    {card.art}
                    <path d="M28 286q91 14 182 0v44q-91 14-182 0z" fill="#161819" />
                    {card.title.map((line, i) => (
                      <text key={line} x="119" y={310 + i * 17} textAnchor="middle" fontSize="13" fontWeight="700" className="font-graduate" fill="#fff" stroke="none">{line}</text>
                    ))}
                  </Face>
                  <div className={`${FACE} flex [transform:rotateY(180deg)] flex-col items-center justify-center border-2 border-black bg-ink p-6 text-center`}>
                    <h3 className="font-graduate text-xl leading-[26px] font-bold text-white">{card.title.join(" ")}</h3>
                    <p className="mt-4 font-mono text-xs leading-4 font-medium text-light-grey">{card.back}</p>
                  </div>
                </div>
              </li>
            ))}
            <li className="relative h-[357px] w-[238px] shrink-0 snap-start">
              <Face numeral="X" className="absolute inset-0 rounded-2xl opacity-[.98] hover:opacity-100">
                <TomatoCall x={24} y={50} width={190} height={180} className="text-ink" />
                {["We think you're", "in the right place"].map((line, i) => (
                  <text key={line} x="119" y={250 + i * 21} textAnchor="middle" fontSize="14" fontWeight="700" fill="#161819" stroke="none">{line}</text>
                ))}
              </Face>
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-primary absolute bottom-9 left-1/2 !h-[37px] -translate-x-1/2 whitespace-nowrap">Browse the repo</a>
            </li>
          </ul>
        </Cell>
        <TomatoEngraving className="pointer-events-none absolute bottom-[-120px] left-[-12.5%] z-20 hidden w-[50%] max-w-[660px] text-ink md:block" />
      </Grid>
    </div>
  );
}

function Face({ numeral, className, children }: { numeral: string; className: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 238 357" className={`${className} bg-cream`} fill="none" stroke="#161819" strokeWidth="1.5" strokeLinejoin="round">
      <rect x=".75" y=".75" width="236.5" height="355.5" rx="16" />
      <rect x="12" y="19" width="214" height="326" />
      <rect x="21" y="28" width="196" height="308" />
      <rect x="16.5" y="23.5" width="205" height="317" strokeWidth="9" strokeDasharray="1.5 7" />
      <path d="M99 13h52l-12 28H87z" fill="#fffef8" />
      <text x="119" y="33" textAnchor="middle" fontSize="17" fontWeight="700" className="font-graduate" fill="#161819" stroke="none">{numeral}</text>
      {children}
    </svg>
  );
}
