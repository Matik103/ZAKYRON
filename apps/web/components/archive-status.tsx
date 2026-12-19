import Link from "next/link";

export function ArchiveStatus({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <aside className="mt-8 max-w-2xl border border-line bg-white px-5 py-4">
      <p className="font-medium text-navy">{title}</p>
      <div className="mt-2 space-y-2 text-sm leading-relaxed">{children}</div>
      <p className="mt-4 flex flex-wrap gap-3">
        <Link href="/archive/record" className="inline-flex min-h-11 items-center bg-navy px-4 text-sm text-ivory">Open your record</Link>
        <Link href="/archive/rights" className="inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">Your rights</Link>
      </p>
    </aside>
  );
}
