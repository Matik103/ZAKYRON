import { Suspense } from "react";
import { ArchiveNav } from "@/components/archive-nav";
import { ArchiveShell } from "@/components/archive-shell";
import { atlasDeathReportingEnabled } from "@/lib/atlas/flags";
import { staffMayReviewAtlas } from "@/lib/admin/session";

export default function ArchiveLayout({ children }: { children: React.ReactNode }) {
  return (
    <ArchiveShell
      navigation={(
        <Suspense fallback={<nav aria-label="Archive" className="min-h-11" />}>
          <ArchiveNavigation />
        </Suspense>
      )}
    >
      {children}
    </ArchiveShell>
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
