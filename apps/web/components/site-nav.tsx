import Link from "next/link";
import { Menu } from "lucide-react";

const LINKS = [
  ["Platform", "/#platform"],
  ["Open Source", "/#community"],
  ["Pricing", "/#pricing"],
  ["Case studies", "/#case-studies"],
  ["Blog", "/#manifesto"],
  ["Docs", "/#api"],
];

export function SiteNav() {
  return (
    <header className="sticky top-0 z-50 h-[79px]">
      <nav className="mx-auto flex h-full w-[calc(100%-32px)] max-w-[1320px] items-center border-x border-light-grey bg-cream">
        <Link href="/" className="mr-8 flex items-center gap-1.5 pl-4 text-[21px] font-bold tracking-[-0.06em] text-ink">
          <svg viewBox="0 0 20 12" className="h-3 w-5" fill="currentColor" aria-hidden>
            <path d="M5 2h15l-5 8H0z" />
          </svg>
          Tomato
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map(([label, href]) => (
            <li key={label}>
              <Link href={href} className="text-nav block whitespace-nowrap rounded-2xl px-3 py-1 text-gray-600 transition-colors hover:bg-yellow/50">
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-4 pr-4">
          <Link href="/order/demo" className="hidden h-8 items-center gap-3 rounded-[6px] bg-black px-4 text-white xl:flex">
            <span className="flex items-center gap-1.5 text-sm font-bold">
              <span className="relative flex size-1.5" aria-hidden>
                <span className="absolute inset-0 animate-ping rounded-full bg-red-500" />
                <span className="relative size-1.5 rounded-full bg-red-500" />
              </span>
              Live.
            </span>
            <span className="font-mono text-xs">1,247 orders in the last minute →</span>
          </Link>
          <Link href="/login" className="text-nav whitespace-nowrap px-3 text-gray-600 hover:text-ink">
            Log in
          </Link>
          <Link href="/signup" className="btn btn-primary !h-8">
            Contact
          </Link>
          <details className="lg:hidden">
            <summary className="flex size-9 cursor-pointer list-none items-center justify-center" aria-label="Menu">
              <Menu className="size-5" />
            </summary>
            <ul className="absolute inset-x-4 top-[79px] border border-light-grey bg-cream p-4">
              {LINKS.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="text-nav block py-2 text-gray-600">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </nav>
    </header>
  );
}
