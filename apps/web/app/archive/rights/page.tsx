import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { RightsWorkspace } from "@/components/rights-workspace";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Your rights",
  description: "Export private archive data or request deletion, with the limits of each action stated plainly.",
};

export default function RightsPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Your rights</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">You can take a copy. Deletion is a reviewed request.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Export gives you the private data this account can read. A deletion request asks the archive to review what can be removed. Neither action publishes a record or opens it to research.</p>
      <Suspense fallback={<p className="mt-8 text-sm">Loading your rights…</p>}>
        <RightsSession />
      </Suspense>
    </main>
  );
}

async function RightsSession() {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=%2Farchive%2Frights");
  const supabase = await createSupabaseServerClient();
  const result = supabase
    ? await supabase.from("archive_rights_requests").select("id, status, note, created_at").eq("user_id", user.id).order("created_at", { ascending: false })
    : { data: [], error: { message: "unavailable" } };
  const requests = result.error ? [] : result.data ?? [];
  return (
    <>
      {result.error ? <p className="mt-8 text-sm">Your rights requests could not be loaded. Export is still available below.</p> : null}
      <RightsWorkspace
        requests={requests.map((request) => ({
          id: request.id,
          status: request.status,
          createdAt: request.created_at,
          note: request.note ?? "",
        }))}
      />
    </>
  );
}
