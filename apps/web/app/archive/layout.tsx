import { ArchiveNav } from "@/components/archive-nav";
import { IllustrativeBanner } from "@/components/illustrative-banner";

export default function ArchiveLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <IllustrativeBanner />
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-10 md:grid-cols-[220px_minmax(0,1fr)]">
        <ArchiveNav />
        <div>{children}</div>
      </div>
    </div>
  );
}
