"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { signOut } from "@/lib/auth/actions";
import { archiveHome, exploreAtlas, isCurrentPath, primaryNavigation, signIn, signOutLabel } from "@/lib/site-nav";

const linkClass = "inline-flex h-16 items-center px-3 text-sm text-ink transition-colors hover:text-navy aria-[current=page]:text-navy aria-[current=page]:underline aria-[current=page]:decoration-gold aria-[current=page]:underline-offset-8";
const ctaClass = "inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap bg-navy px-5 text-sm text-ivory transition-colors hover:bg-[#1b344f]";

export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);
  const accountHref = signedIn ? archiveHome.href : signIn.href;
  const accountLabel = signedIn ? archiveHome.label : signIn.label;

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
    <header className="sticky top-0 z-30 border-b border-line bg-ivory">
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[auto_minmax(0,1fr)_auto] items-center px-4 sm:px-6">
        <Link href="/" className="col-start-1 inline-flex h-16 items-center gap-3 justify-self-start text-navy" aria-label="ZAKYRON home">
          <Image src="/emblem.png" alt="" width={42} height={42} priority className="h-10 w-10 rounded-full object-contain" />
          <span className="font-heading text-lg tracking-[0.12em]">ZAKYRON</span>
        </Link>
        <nav className="col-start-2 hidden h-16 items-stretch justify-center xl:flex" aria-label="Primary navigation">
          {primaryNavigation.map((link) => (
            <Link key={link.href} href={link.href} aria-current={isCurrentPath(pathname, link.href) ? "page" : undefined} className={`${linkClass} whitespace-nowrap`}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="col-start-3 hidden h-16 shrink-0 items-center justify-self-end gap-2 xl:flex">
          <Link href={accountHref} aria-current={isCurrentPath(pathname, accountHref) ? "page" : undefined} className={`${linkClass} whitespace-nowrap`}>
            {accountLabel}
          </Link>
          {signedIn ? (
            <form action={signOut}>
              <button type="submit" className={`${linkClass} whitespace-nowrap`}>{signOutLabel}</button>
            </form>
          ) : null}
          <Link href={exploreAtlas.href} className={ctaClass}>{exploreAtlas.label}</Link>
        </div>
        <button
          ref={menuButton}
          type="button"
          className="col-start-3 inline-flex min-h-11 items-center justify-self-end border border-navy px-4 text-sm text-navy xl:hidden"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpenPath(open ? null : pathname)}
        >
          {open ? "Close menu" : "Menu"}
        </button>
      </div>
      {open ? (
        <nav id={menuId} className="border-t border-line px-6 py-4 xl:hidden" aria-label="Mobile navigation">
          <ul className="grid gap-1">
            {primaryNavigation.map((link) => (
              <li key={link.href}>
                <Link href={link.href} aria-current={isCurrentPath(pathname, link.href) ? "page" : undefined} className="block min-h-11 py-3 text-navy" onClick={() => setOpenPath(null)}>
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href={accountHref} className="block min-h-11 py-3 text-navy" onClick={() => setOpenPath(null)}>{accountLabel}</Link>
            </li>
            {signedIn ? (
              <li>
                <form action={signOut}>
                  <button type="submit" className="block min-h-11 py-3 text-navy">{signOutLabel}</button>
                </form>
              </li>
            ) : null}
            <li className="pt-2">
              <Link href={exploreAtlas.href} className={`${ctaClass} w-full`} onClick={() => setOpenPath(null)}>{exploreAtlas.label}</Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
