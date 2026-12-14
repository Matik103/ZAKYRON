import { ArchiveNav } from "@/components/archive-nav";
import { currentUser } from "@/lib/supabase/server";

export default async function ArchiveLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const atlasReviewer = user?.app_metadata?.atlas_reviewer === true;
  const deathReportingEnabled = process.env.ATLAS_DEATH_REPORTING_ENABLED === "true";
  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-6 py-12 md:grid-cols-[200px_minmax(0,1fr)]">
      <ArchiveNav atlasReviewer={atlasReviewer} deathReportingEnabled={deathReportingEnabled} />
      <div>{children}</div>
    </div>
  );
}
