import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { archiveHome, footerNavigation, signOutLabel } from "@/lib/site-nav";

const groups = [
  ["Explore", footerNavigation.explore],
  ["Institution", footerNavigation.institution],
  ["Policies", footerNavigation.policies],
] as const;

export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  const connectLinks = signedIn
    ? [
        { href: "/contact", label: "Contact" },
        archiveHome,
      ]
    : footerNavigation.connect;

  return (
    <footer className="mt-auto border-t border-line bg-ivory">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-12 lg:grid-cols-[minmax(16rem,1.15fr)_minmax(0,3fr)]">
        <div>
          <Link href="/" className="inline-flex items-center gap-3" aria-label="ZAKYRON home">
            <Image src="/emblem.png" alt="" width={48} height={48} className="h-12 w-12 rounded-full object-contain" />
            <span className="font-heading text-lg tracking-[0.12em] text-navy">ZAKYRON</span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink">Remembering the past. Understanding the present. Helping protect the future.</p>
          <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate">A global human archive and human-development research initiative, guided by dignity, evidence, and responsible stewardship.</p>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
          {groups.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <p className="text-xs tracking-[0.14em] text-gold-deep uppercase">{title}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-ink underline-offset-4 transition-colors hover:text-navy hover:underline hover:decoration-gold">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <nav aria-label="Connect">
            <p className="text-xs tracking-[0.14em] text-gold-deep uppercase">Connect</p>
            <ul className="mt-3 space-y-2 text-sm">
              {connectLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-ink underline-offset-4 transition-colors hover:text-navy hover:underline hover:decoration-gold">{link.label}</Link>
                </li>
              ))}
              {signedIn ? (
                <li>
                  <form action={signOut}>
                    <button type="submit" className="text-ink underline-offset-4 transition-colors hover:text-navy hover:underline hover:decoration-gold">{signOutLabel}</button>
                  </form>
                </li>
              ) : null}
            </ul>
          </nav>
        </div>
        <div className="border-t border-line pt-6 text-xs text-slate lg:col-span-2">
          <p className="font-medium text-navy">Direct contact</p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
            <a href="mailto:contact@zakyron.org" className="hover:text-navy hover:underline">General: contact@zakyron.org</a>
            <a href="mailto:privacy@zakyron.org" className="hover:text-navy hover:underline">Privacy: privacy@zakyron.org</a>
            <a href="mailto:security@zakyron.org" className="hover:text-navy hover:underline">Security: security@zakyron.org</a>
            <a href="mailto:support@zakyron.org" className="hover:text-navy hover:underline">Support: support@zakyron.org</a>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-5 text-xs text-slate sm:flex-row sm:items-center sm:justify-between">
          <p>Every life is part of humanity&apos;s story.</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <a href="https://zakyron.org" className="hover:text-navy hover:underline hover:decoration-gold">zakyron.org</a>
            <span>© 2026 ZAKYRON</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
