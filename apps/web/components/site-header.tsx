"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/atlas", label: "Atlas" },
  { href: "/research", label: "Research" },
  { href: "/mission", label: "Mission" },
  { href: "/governance", label: "Governance" },
  { href: "/privacy", label: "Privacy" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-ivory/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="font-heading text-lg tracking-wide text-navy">
          ZAKYRON
        </Link>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href || pathname.startsWith(`${link.href}/`) ? "page" : undefined}
              className="text-sm text-ink aria-[current=page]:text-navy aria-[current=page]:underline aria-[current=page]:decoration-gold aria-[current=page]:underline-offset-8"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Link href="/archive" className="text-sm text-navy">
            Preview archive
          </Link>
          <Link href="/atlas" className="inline-flex min-h-11 items-center bg-navy px-4 text-sm text-ivory">
            Explore atlas
          </Link>
        </div>
        <button
          type="button"
          className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy md:hidden"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open ? (
        <nav className="border-t border-line px-6 py-4 md:hidden" aria-label="Mobile">
          <ul className="space-y-1">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block py-2 text-navy"
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/archive" className="block py-2 text-navy" onClick={() => setOpen(false)}>
                Preview archive
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
