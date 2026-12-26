import Image from "next/image";
import Link from "next/link";
import { Menu } from "lucide-react";
import { REPO_URL, REPORT_URL } from "@/lib/github";
import tomatoLogo from "@/public/Tomato_icon_secondary.png";

const LINKS = [
  ["Platform", "/#platform"],
  ["Dispatch Engine", "/#engine"],
  ["Benchmarks", "/#benchmarks"],
  ["Repository", REPO_URL],
];

export function SiteNav() {
  return (
    <header className="sticky top-0 z-50 h-[79px]">
      <nav className="mx-auto flex h-full w-[calc(100%-32px)] max-w-[1320px] items-center border-x border-light-grey bg-cream">
        <Link href="/" aria-label="Tomato home" className="mr-8 flex items-center pl-4">
          <span className="relative block h-8 w-[136px] overflow-hidden">
            <Image
              src={tomatoLogo}
              alt="Tomato"
              priority
              className="pointer-events-none absolute top-1/2 left-1/2 h-[76px] w-auto max-w-none -translate-x-1/2 -translate-y-1/2"
            />
          </span>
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
          <a href={REPORT_URL} target="_blank" rel="noreferrer" className="hidden h-8 items-center rounded-[6px] bg-black px-4 font-mono text-xs text-white xl:flex">
            0 double-assignments across 300 orders →
          </a>
          <Link href="/login" className="text-nav whitespace-nowrap px-3 text-gray-600 hover:text-ink">
            Log in
          </Link>
          <Link href="/signup" className="btn btn-primary !h-8">
            Sign up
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
