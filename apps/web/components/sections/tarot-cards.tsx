import Link from "next/link";
import type { ReactNode } from "react";
import { Flag } from "lucide-react";
import { Cell, Grid } from "@/components/layout/grid";
import { Scooter } from "@/components/brand/scooter";
import { Restaurant } from "@/components/brand/restaurant";

const CARDS = [
  {
    numeral: "III",
    title: ["You love black-box", "dispatch"],
    back: "Who needs to know why a rider was sent across town? Your support team can just say “the algorithm” with confidence. Customers adore that.",
    art: (
      <>
        <path d="M60 130l59-30 59 30v70l-59 32-59-32z" fill="#161819" />
        <path d="M60 130l59 32 59-32M119 162v70" stroke="#fffef8" />
        <text x="119" y="86" textAnchor="middle" fontSize="52" className="font-graduate" fill="#161819" stroke="none">?</text>
        <Scooter x="78" y="232" width="82" height="55" />
      </>
    ),
  },
  {
    numeral: "IV",
    title: ["You love locked-in", "SaaS"],
    back: "Who doesn’t!? Well, we don’t. Tomato is for those who like their data exportable, their contracts short and their escape hatch wide open.",
    art: (
      <>
        <path d="M88 150v-32a31 31 0 0 1 62 0v32" strokeWidth="10" />
        <rect x="66" y="148" width="106" height="92" rx="12" fill="#161819" />
        <circle cx="119" cy="186" r="11" fill="#fde68a" />
        <path d="M119 192v24" stroke="#fde68a" strokeWidth="7" />
        <path d="M40 262q20-12 40 0t40 0 40 0 40 0M54 276q20-12 40 0t40 0 40 0" />
      </>
    ),
  },
  {
    numeral: "V",
    title: ["Prefer to", "go alone"],
    back: "You can. We’re open source. But if you want a crew that has ridden through match nights and monsoon Fridays, we’re on call. No hype.",
    art: (
      <>
        <Restaurant x="62" y="54" width="114" height="114" />
        <path d="M34 190h170M34 200h170" />
        <Scooter x="56" y="196" width="126" height="84" />
        <path d="M34 280h170" />
      </>
    ),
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
            Tomato is an <Link href="#community" className="underline underline-offset-4">open source dispatch backend</Link> for teams that want control and flexibility. More freedom, more power… and yes, a bit more responsibility and commitment. We might not be for you if:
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
                    <h3 className="font-graduate text-2xl leading-[30px] font-bold text-white">{card.title.join(" ")}</h3>
                    <p className="mt-4 font-mono text-sm leading-[17.5px] font-medium text-light-grey">{card.back}</p>
                  </div>
                </div>
              </li>
            ))}
            <li className="relative h-[357px] w-[238px] shrink-0 snap-start">
              <Face numeral="X" className="absolute inset-0 rounded-2xl opacity-[.98] hover:opacity-100">
                <path d="M84 78v24M72 90h24M150 66v14M143 73h14M119 100v36M101 118h36" />
                <Scooter x="67" y="126" width="104" height="70" />
                <path d="M66 204q53 14 106 0M82 214q37 8 74 0" />
                {["But in case, you know,", "you do care about some", "of those things"].map((line, i) => (
                  <text key={line} x="119" y={236 + i * 21} textAnchor="middle" fontSize="14" fontWeight="700" fill="#161819" stroke="none">{line}</text>
                ))}
              </Face>
              <Link href="/signup" className="btn btn-primary absolute bottom-9 left-1/2 !h-[37px] w-[124px] -translate-x-1/2">Give us a call</Link>
            </li>
          </ul>
        </Cell>
        <TomatoArt />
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

/** Engraved tomato rising over a yellow sun, bleeding off the left edge. */
function TomatoArt() {
  return (
    <svg viewBox="0 0 820 576" aria-hidden className="pointer-events-none absolute bottom-[-120px] left-[-12.5%] z-20 hidden w-[50%] max-w-[660px] text-ink md:block">
      <circle cx="350" cy="470" r="92" className="fill-yellow" />
      <clipPath id="tomato-body">
        <path d="M210 190C90 170 0 250 10 360s100 170 200 148c100 22 206-30 214-142s-92-196-214-176z" />
      </clipPath>
      <g clipPath="url(#tomato-body)">
        <rect width="440" height="576" fill="currentColor" />
        <g fill="none" stroke="#fffef8" strokeLinecap="round">
          {Array.from({ length: 22 }, (_, i) => (
            <path key={i} d={`M${210} 196C${-60 + i * 26} 230 ${-60 + i * 26} 470 210 506`} strokeWidth={1 + (i % 3) * 0.6} strokeDasharray={`${60 + i * 7} 14 ${20 + i} 10`} />
          ))}
        </g>
      </g>
      <path d="M212 196l-70-34 56-4-22-50 42 32 12-56 14 54 46-30-24 48 62 4-70 36-22-14z" fill="currentColor" stroke="#fffef8" strokeWidth="3" />
      <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${20 + i * 17} ${490 + i * 9}h${520 - i * 46}`} strokeDasharray="150 12 60 8 24 8" />
        ))}
      </g>
    </svg>
  );
}
