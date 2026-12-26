import { Cell, Grid } from "@/components/layout/grid";

const STACK = ["Go", "PostgreSQL", "Redis", "H3", "Next.js", "Terraform"];

export function LogoStrip() {
  return (
    <Grid cols={1}>
      <Cell className="px-4 py-16">
        <h3 className="text-mono-eyebrow mb-6 text-center text-ink">Built on</h3>
        <ul className="grid grid-cols-2 gap-8 px-4 sm:grid-cols-3 xl:flex xl:justify-between">
          {STACK.map((name) => (
            <li key={name} className="grid h-[50px] place-items-center text-xl font-bold tracking-tight whitespace-nowrap text-ink opacity-80 transition-opacity hover:opacity-100">
              {name}
            </li>
          ))}
        </ul>
      </Cell>
    </Grid>
  );
}
