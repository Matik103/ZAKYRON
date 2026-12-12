import { provenance } from "@/lib/content";

const rows = [
  ["Source", provenance.source],
  ["Period", provenance.period],
  ["Method", provenance.method],
  ["Limitations", provenance.limitations],
] as const;

export function Provenance() {
  return (
    <dl className="border-t border-line">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="text-sm text-slate">{label}</dt>
          <dd className="text-sm text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
