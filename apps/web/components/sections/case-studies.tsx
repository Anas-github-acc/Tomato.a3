import { Cell, Grid } from "@/components/layout/grid";
import { Scooter } from "@/components/brand/scooter";

const STUDIES = [
  {
    brand: "SAFFRON&CO",
    quote: "We’re enjoying the control we get from Tomato. We can see every rider, change any rule, and keep our promise that food arrives hot.",
    name: "Ananya Mehta",
    title: "Head of Digital",
    stats: [["120+ kitchens", "dispatching from one shared queue"], ["18k orders", "a day across delivery and pickup"], ["Riding in 9 cities", "with local zones and payouts"]],
  },
  {
    brand: "CRUST CLUB",
    quote: "We’ve built our own surge and batching services on top of Tomato, tailored to how our ovens actually work on a match night.",
    name: "Daniel Okafor",
    title: "CTO",
    stats: [["250+ stores", "sending orders through one API"], ["20+ systems integrated", "from POS to kitchen screens"], ["All delivery channels", "including partner fleets"]],
  },
];

export function CaseStudies() {
  return (
    <Grid id="case-studies" className="border-t border-light-grey">
      <Cell col={2} span={2} className="bg-cream">
        {STUDIES.map((s, i) => (
          <article key={s.brand} className="relative border-b border-light-grey">
            <div className="grid md:grid-cols-2">
              <div className={`flex h-[380px] justify-center overflow-hidden pt-10 ${i ? "md:order-2 md:border-l" : "md:border-r"} border-light-grey`}>
                <Phone brand={s.brand} />
              </div>
              <figure className="flex flex-col justify-center p-5 transition-colors hover:bg-white/70">
                <div className="p-4">
                  <span className="text-4xl font-bold text-dark-grey">“</span>
                  <blockquote className="text-quote text-gray-900">{s.quote}</blockquote>
                  <figcaption className="mt-6 flex items-center justify-end gap-2 text-sm">
                    <span><b>{s.name}</b>, {s.title}</span>
                    <span className="font-bold tracking-tight">{s.brand}</span>
                    <b className="ml-3">→</b>
                  </figcaption>
                </div>
              </figure>
            </div>
            <ul className="grid divide-y divide-light-grey border-t border-light-grey bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
              {s.stats.map(([lead, text]) => (
                <li key={lead} className="px-10 py-8 text-lg leading-[27px] tracking-[-0.45px]">
                  <b className="block">{lead}</b>
                  {text}
                </li>
              ))}
            </ul>
            {i === 0 && <Scooter className="absolute top-[320px] left-[420px] hidden h-[90px] w-[135px] text-ink xl:block" />}
          </article>
        ))}
      </Cell>
    </Grid>
  );
}

function Phone({ brand }: { brand: string }) {
  return (
    <div className="h-[500px] w-[230px] shrink-0 rounded-[35px] bg-ink p-2 shadow-[0_25px_50px_-12px_rgba(0,0,0,.25)]" aria-hidden>
      <div className="relative size-full overflow-hidden rounded-[28px] bg-gray-900">
        <span className="absolute top-2 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
        <p className="pt-10 text-center text-sm font-bold text-white">{brand}</p>
        <svg viewBox="0 0 214 420" className="mt-3 w-full" fill="none" stroke="currentColor">
          <g className="text-white/15">
            {[20, 70, 130, 190, 250, 310].map((y) => <path key={y} d={`M0 ${y}l214 30`} />)}
            {[30, 90, 150, 200].map((x) => <path key={x} d={`M${x} 0l-40 420`} />)}
          </g>
          <path d="M50 280L72 190 132 198 150 110 172 60" className="text-white" strokeWidth="2.5" />
          <circle cx="50" cy="280" r="7" className="fill-white" />
          <circle cx="172" cy="60" r="7" className="fill-yellow" />
          <circle cx="132" cy="198" r="5" className="fill-yellow" />
        </svg>
        <div className="absolute inset-x-3 top-[255px] rounded-xl bg-cream p-3 text-xs">
          <p className="font-bold">Rider is 4 min away</p>
          <p className="text-gray-500">Order #4821 · picked up</p>
        </div>
      </div>
    </div>
  );
}
