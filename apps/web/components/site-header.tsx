"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/atlas", label: "Human Atlas" },
  { href: "/research", label: "Research" },
  { href: "/methodology", label: "Methodology" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/mission", label: "Mission" },
  { href: "/governance", label: "Governance" },
  { href: "/privacy", label: "Privacy" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-ivory/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-3 text-navy" aria-label="ZAKYRON home">
          <Image src="/emblem.png" alt="" width={42} height={42} priority className="h-10 w-10 rounded-full object-contain" />
          <span className="font-heading text-lg tracking-[0.12em]">ZAKYRON</span>
        </Link>
        <nav className="hidden items-center gap-5 xl:flex" aria-label="Primary navigation">
          {links.map((link) => (
            <Link key={link.href} href={link.href} aria-current={pathname === link.href || pathname.startsWith(`${link.href}/`) ? "page" : undefined} className="text-sm text-ink transition-colors hover:text-navy aria-[current=page]:text-navy aria-[current=page]:underline aria-[current=page]:decoration-gold aria-[current=page]:underline-offset-8">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 xl:flex">
          <Link href="/archive" className="text-sm text-navy">Human Archive</Link>
          <Link href="/account/sign-in" className="text-sm text-navy">Sign in</Link>
          <Link href="/atlas" className="inline-flex min-h-11 items-center bg-navy px-4 text-sm text-ivory transition-colors hover:bg-[#1b344f]">Explore atlas</Link>
        </div>
        <button type="button" className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy xl:hidden" aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen((value) => !value)}>
          {open ? "Close menu" : "Menu"}
        </button>
      </div>
      {open ? (
        <nav id="mobile-navigation" className="border-t border-line px-6 py-4 xl:hidden" aria-label="Mobile navigation">
          <ul className="grid gap-1 sm:grid-cols-2">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} aria-current={pathname === link.href || pathname.startsWith(`${link.href}/`) ? "page" : undefined} className="block min-h-11 py-3 text-navy" onClick={() => setOpen(false)}>{link.label}</Link>
              </li>
            ))}
            <li><Link href="/archive" className="block min-h-11 py-3 text-navy" onClick={() => setOpen(false)}>Human Archive</Link></li>
            <li><Link href="/account/sign-in" className="block min-h-11 py-3 text-navy" onClick={() => setOpen(false)}>Sign in</Link></li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
