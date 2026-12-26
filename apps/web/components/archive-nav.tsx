"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/archive", label: "Overview" },
  { href: "/archive/contributions", label: "My Contributions" },
  { href: "/archive/record", label: "Human record" },
  { href: "/archive/timeline", label: "Life timeline" },
  { href: "/archive/library", label: "Personal archive" },
  { href: "/archive/family", label: "Family" },
  { href: "/archive/consent", label: "Consent and privacy" },
  { href: "/archive/rights", label: "Your rights" },
  { href: "/archive/legacy", label: "Legacy & Continuity" },
];

export function ArchiveNav({ atlasReviewer = false, deathReportingEnabled = false }: { atlasReviewer?: boolean; deathReportingEnabled?: boolean }) {
  const pathname = usePathname();

  const visibleLinks = [
    ...links,
    ...(deathReportingEnabled ? [{ href: "/archive/death-report", label: "Report a death" }] : []),
    ...(atlasReviewer ? [{ href: "/archive/review", label: "Atlas review" }] : []),
  ];

  return (
    <nav aria-label="Archive" className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
      {visibleLinks.map((link) => {
        const current = link.href === "/archive" ? pathname === "/archive" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={current ? "page" : undefined}
            className="inline-flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-1 text-sm text-ink aria-[current=page]:border-gold aria-[current=page]:text-navy"
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function ArchiveNavFallback() {
  return (
    <nav aria-label="Archive" className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="inline-flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-1 text-sm text-ink"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
