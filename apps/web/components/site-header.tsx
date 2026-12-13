"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { exploreAtlas, isCurrentPath, primaryNavigation, signIn } from "@/lib/site-nav";

const linkClass = "text-sm text-ink transition-colors hover:text-navy aria-[current=page]:text-navy aria-[current=page]:underline aria-[current=page]:decoration-gold aria-[current=page]:underline-offset-8";
const ctaClass = "inline-flex min-h-11 items-center justify-center bg-navy px-5 text-sm text-ivory transition-colors hover:bg-[#1b344f]";

export function SiteHeader() {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpenPath(null);
      menuButton.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-ivory/95 backdrop-blur-sm">
      <div className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
        <Link href="/" className="relative z-10 flex shrink-0 items-center gap-3 text-navy" aria-label="ZAKYRON home">
          <Image src="/emblem.png" alt="" width={42} height={42} priority className="h-10 w-10 rounded-full object-contain" />
          <span className="font-heading text-lg tracking-[0.12em]">ZAKYRON</span>
        </Link>
        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 lg:flex" aria-label="Primary navigation">
          {primaryNavigation.map((link) => (
            <Link key={link.href} href={link.href} aria-current={isCurrentPath(pathname, link.href) ? "page" : undefined} className={`${linkClass} whitespace-nowrap`}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="relative z-10 hidden items-center gap-5 lg:flex">
          <Link href={signIn.href} aria-current={isCurrentPath(pathname, signIn.href) ? "page" : undefined} className={`${linkClass} whitespace-nowrap`}>
            {signIn.label}
          </Link>
          <Link href={exploreAtlas.href} className={ctaClass}>{exploreAtlas.label}</Link>
        </div>
        <button
          ref={menuButton}
          type="button"
          className="relative z-10 inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy lg:hidden"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpenPath(open ? null : pathname)}
        >
          {open ? "Close menu" : "Menu"}
        </button>
      </div>
      {open ? (
        <nav id={menuId} className="border-t border-line px-6 py-4 lg:hidden" aria-label="Mobile navigation">
          <ul className="grid gap-1">
            {primaryNavigation.map((link) => (
              <li key={link.href}>
                <Link href={link.href} aria-current={isCurrentPath(pathname, link.href) ? "page" : undefined} className="block min-h-11 py-3 text-navy" onClick={() => setOpenPath(null)}>
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href={signIn.href} className="block min-h-11 py-3 text-navy" onClick={() => setOpenPath(null)}>{signIn.label}</Link>
            </li>
            <li className="pt-2">
              <Link href={exploreAtlas.href} className={`${ctaClass} w-full`} onClick={() => setOpenPath(null)}>{exploreAtlas.label}</Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
