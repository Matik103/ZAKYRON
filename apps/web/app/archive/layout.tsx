import { ArchiveNav } from "@/components/archive-nav";

export default function ArchiveLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-6 py-12 md:grid-cols-[200px_minmax(0,1fr)]">
      <ArchiveNav />
      <div>{children}</div>
    </div>
  );
}
