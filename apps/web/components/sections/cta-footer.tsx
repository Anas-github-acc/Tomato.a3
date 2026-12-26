import Link from "next/link";

const COLUMNS: Record<string, [string, string][]> = {
  Product: [["Platform", "/#platform"], ["Riders", "/rider"], ["Live demo", "/order/demo"], ["Pricing", "/#pricing"]],
  Developers: [["Docs", "/docs"], ["API", "/docs"], ["Changelog", "#"], ["Status", "#"]],
  Company: [["About", "#"], ["Customers", "#"], ["Careers", "#"], ["Contact", "#"]],
  Legal: [["Terms", "#"], ["Privacy", "#"], ["Security", "#"], ["DPA", "#"]],
};

export function CtaFooter() {
  return (
    <footer className="border-t border-border bg-muted">
      <div className="mx-auto max-w-7xl px-6 py-20 lg:px-28">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
          {Object.entries(COLUMNS).map(([heading, links]) => (
            <div key={heading}>
              <h3 className="mb-4 text-sm font-medium">{heading}</h3>
              <ul className="space-y-3 text-sm text-muted-foreground">
                {links.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href} className="transition-colors hover:text-foreground">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium">Tomato</span>
            <span className="tomato-dot" aria-hidden />
            <span className="ml-3 text-muted-foreground">© 2026 Tomato Labs</span>
          </div>
          <ul className="flex gap-4 font-mono text-[11px] text-muted-foreground">
            <li>v0.1 · hackathon build</li>
            <li className="hidden sm:block">status.tomato.dev</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
