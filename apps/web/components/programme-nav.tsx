import Link from "next/link";
import { PROGRAMMES, programmePath, type Programme } from "@/lib/programmes/taxonomy";

export function ProgrammeNav({ current }: { current?: Programme }) {
  return (
    <nav aria-label="Programmes" className="mt-8 flex flex-wrap gap-2">
      <Link href="/programmes" className="inline-flex min-h-11 items-center border border-line px-3 text-sm text-navy">
        All programmes
      </Link>
      {PROGRAMMES.map((programme) => (
        <Link
          key={programme.key}
          href={programmePath(programme)}
          aria-current={current?.key === programme.key ? "page" : undefined}
          className="inline-flex min-h-11 items-center border border-line px-3 text-sm text-navy aria-[current=page]:border-navy aria-[current=page]:bg-navy aria-[current=page]:text-ivory"
        >
          {programme.label}
        </Link>
      ))}
    </nav>
  );
}

export function SubcategoryNav({ programme, current }: { programme: Programme; current?: string }) {
  return (
    <nav aria-label={`${programme.label} areas`} className="mt-6 flex flex-wrap gap-2">
      {programme.subcategories.map((subcategory) => (
        <Link
          key={subcategory.key}
          href={programmePath(programme, subcategory.key)}
          aria-current={current === subcategory.key ? "page" : undefined}
          className="inline-flex min-h-10 items-center border border-line px-3 text-xs text-navy aria-[current=page]:border-gold-deep"
        >
          {subcategory.label}
        </Link>
      ))}
    </nav>
  );
}
