import Image from "next/image";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-ivory">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-3" aria-label="ZAKYRON home">
            <Image src="/emblem.png" alt="" width={48} height={48} className="h-12 w-12 rounded-full object-contain" />
            <span className="font-heading text-lg tracking-[0.12em] text-navy">ZAKYRON</span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink">Remembering the past. Understanding the present. Helping protect the future.</p>
          <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate">A founder-led project in development. This website is a design and information preview, not an operating human archive, population registry, or research service.</p>
        </div>
        <div>
          <p className="text-sm text-gold-deep">Institution</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/mission" className="hover:underline">Mission</Link></li>
            <li><Link href="/how-it-works" className="hover:underline">How it works</Link></li>
            <li><Link href="/about" className="hover:underline">About ZAKYRON</Link></li>
            <li><Link href="/governance" className="hover:underline">Governance</Link></li>
            <li><Link href="/privacy" className="hover:underline">Privacy and trust</Link></li>
            <li><Link href="/contact" className="hover:underline">Contact</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm text-gold-deep">Explore the work</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/atlas" className="hover:underline">Human Atlas</Link></li>
            <li><Link href="/research" className="hover:underline">Research and insights</Link></li>
            <li><Link href="/methodology" className="hover:underline">Methodology</Link></li>
            <li><Link href="/research/mortality" className="hover:underline">Mortality Observatory</Link></li>
            <li><Link href="/archive" className="hover:underline">Human Archive preview</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-5 text-xs text-slate sm:flex-row sm:items-center sm:justify-between">
          <p>Every life is part of humanity&apos;s story.</p>
          <p>© {new Date().getFullYear()} ZAKYRON · Working identity; clearance pending.</p>
        </div>
      </div>
    </footer>
  );
}
