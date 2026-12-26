import { Cell, Grid } from "@/components/layout/grid";

const BRANDS = [
  { name: "SAFFRON&CO", className: "text-lg tracking-tight", study: true },
  { name: "CRUST CLUB", className: "text-lg tracking-[0.14em]", study: true },
  { name: "biryani bros", className: "text-xl tracking-[-0.06em]" },
  { name: "WOK/EXPRESS", className: "text-lg italic tracking-tighter", study: true },
  { name: "rollhouse", className: "text-xl tracking-wide" },
  { name: "CurryLoop", className: "text-xl tracking-[-0.08em]" },
];

export function LogoStrip() {
  return (
    <Grid cols={1}>
      <Cell className="px-4 py-16">
        <h3 className="text-mono-eyebrow mb-6 text-center text-ink">Adopted by crews moving food worldwide</h3>
        <ul className="grid grid-cols-2 gap-8 px-4 sm:grid-cols-3 xl:flex xl:justify-between">
          {BRANDS.map((b) => (
            <li key={b.name} className="grid grid-rows-[50px_16px] justify-items-center gap-4 opacity-80 transition-opacity hover:opacity-100">
              <span className={`self-center whitespace-nowrap font-bold text-ink ${b.className}`}>{b.name}</span>
              {b.study && (
                <a href="#case-studies" className="h-4 rounded-[4px] bg-dirty-cream px-1.5 text-[10px] leading-4 font-medium text-dark-grey hover:bg-yellow">
                  Case study
                </a>
              )}
            </li>
          ))}
        </ul>
      </Cell>
    </Grid>
  );
}
