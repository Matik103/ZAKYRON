import { Suspense } from "react";
import { ArchiveNav } from "@/components/archive-nav";
import { atlasDeathReportingEnabled } from "@/lib/atlas/flags";
import { staffMayReviewAtlas } from "@/lib/admin/session";

export default function ArchiveLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-6 py-12 md:grid-cols-[200px_minmax(0,1fr)]">
      <Suspense fallback={<nav aria-label="Archive" className="min-h-11" />}>
        <ArchiveNavigation />
      </Suspense>
      <div>{children}</div>
    </div>
  );
}

async function ArchiveNavigation() {
  return (
    <ArchiveNav
      atlasReviewer={await staffMayReviewAtlas()}
      deathReportingEnabled={atlasDeathReportingEnabled()}
    />
  );
}
