"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu } from "lucide-react";
import type { Role } from "@/lib/auth/client";
import { signOut, useSession } from "@/lib/auth/hooks";
import tomatoLogo from "@/public/Tomato_icon_secondary.png";

// Mirrors lib/github.ts, which can't be imported here: it declares a "use cache" function (server-only).
const REPO_URL = "https://github.com/Anas-github-acc/Tomato.a3";

const LINKS = [
  ["Platform", "/#platform"],
  ["Dispatch Engine", "/#engine"],
  ["Benchmarks", "/#benchmarks"],
  ["Docs", "/docs"],
  ["Repository", REPO_URL],
];

const ROLE_CTA: Record<Role, { label: string; href: string }> = {
  customer: { label: "Place an order", href: "/order/new" },
  rider: { label: "Go online", href: "/rider" },
  restaurant: { label: "Open demo", href: "/order/demo" },
};

export function SiteNav() {
  const { user, ready } = useSession();
  const cta = user ? (ROLE_CTA[user.role] ?? ROLE_CTA.customer) : null;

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
          {!ready ? (
            <div className="h-8 w-32" aria-hidden />
          ) : user && cta ? (
            <details className="relative">
              <summary className="flex h-8 cursor-pointer list-none items-center gap-2" aria-label="Account menu">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm text-white">
                  {(user.name || user.email).charAt(0).toUpperCase()}
                </span>
                <span className="text-nav hidden max-w-[120px] truncate text-ink sm:block">{user.name}</span>
                <span className="hidden rounded-[4px] border border-light-grey px-1.5 font-mono text-[10px] uppercase text-gray-600 sm:block">
                  {user.role}
                </span>
              </summary>
              <div className="absolute right-0 top-[calc(100%+12px)] flex w-52 flex-col gap-2 border border-light-grey bg-cream p-3">
                <Link href={cta.href} className="btn btn-primary !h-8 justify-center">
                  {cta.label}
                </Link>
                <button type="button" onClick={signOut} className="text-nav cursor-pointer py-1 text-gray-600 hover:text-ink">
                  Sign out
                </button>
              </div>
            </details>
          ) : (
            <>
              <Link href="/login" className="text-nav whitespace-nowrap px-3 text-gray-600 hover:text-ink">
                Log in
              </Link>
              <Link href="/signup" className="btn btn-primary !h-8">
                Sign up
              </Link>
            </>
          )}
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
