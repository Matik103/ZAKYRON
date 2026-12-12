import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-ivory">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-heading text-lg text-navy">ZAKYRON</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink">
            A working preview of a proposed global human archive. The name is not cleared for public adoption. No accounts, datasets, or partnerships are operational.
          </p>
        </div>
        <div>
          <p className="text-sm text-gold-deep">Institution</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/mission">Mission</Link></li>
            <li><Link href="/governance">Governance</Link></li>
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm text-gold-deep">Preview</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/atlas">Human Atlas</Link></li>
            <li><Link href="/research">Research</Link></li>
            <li><Link href="/research/mortality">Mortality observatory</Link></li>
            <li><Link href="/archive">Archive preview</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
