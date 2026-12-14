import { Suspense } from "react";
import { ArchiveNav } from "@/components/archive-nav";
import { atlasDeathReportingEnabled } from "@/lib/atlas/flags";
import { currentUser } from "@/lib/supabase/server";

export default function ArchiveLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-6 py-12 md:grid-cols-[200px_minmax(0,1fr)]">
      <Suspense fallback={<ArchiveNav atlasReviewer={false} deathReportingEnabled={false} />}>
        <ArchiveNavigation />
      </Suspense>
      <div>{children}</div>
    </div>
  );
}

async function ArchiveNavigation() {
  const user = await currentUser();
  return (
    <ArchiveNav
      atlasReviewer={user?.app_metadata?.atlas_reviewer === true}
      deathReportingEnabled={atlasDeathReportingEnabled()}
    />
  );
}
