import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PerspectiveComposer } from "@/components/perspective-composer";
import { ArchiveMediaList } from "@/components/archive-media-list";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";
import { contributionStatusLabel } from "@/lib/perspectives/status";
import { programmeFor } from "@/lib/programmes/taxonomy";

export const metadata: Metadata = {
  title: "My Contributions",
  description: "Create and manage private contributions or submit a perspective for public review.",
};

export default function ContributionsPage({
  searchParams,
}: {
  searchParams: Promise<{ programme?: string; notice?: string; error?: string }>;
}) {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Your account</p>
      <h1 className="mt-3 text-4xl text-navy">My Contributions</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">
        Preserve a thought, experience, question or idea. Contributions remain private unless you explicitly submit them for public review.
        Human authorship is required. AI-generated submissions are not accepted.
      </p>
      <Suspense fallback={<p className="mt-8 text-sm text-slate">Loading your contributions…</p>}>
        <ContributionsSession searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ContributionsSession({
  searchParams,
}: {
  searchParams: Promise<{ programme?: string; notice?: string; error?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/archive/contributions");
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data } = supabase
    ? await supabase
        .from("perspective_contributions")
        .select("id,contribution_type,title,topic,visibility,moderation_status,programme_key,human_authorship_attested,moderation_reason,updated_at")
        .eq("owner_user_id", user.id)
        .order("updated_at", { ascending: false })
    : { data: [] };

  return (
    <>
      {params.notice === "deleted" ? <p role="status" className="mt-4 text-sm">The contribution was deleted.</p> : null}
      <Link href="/perspectives" className="mt-6 inline-flex min-h-11 items-center border border-navy px-4 text-sm text-navy">
        Explore Human Perspectives
      </Link>
      <section className="mt-10">
        <h2 className="text-2xl text-navy">Your contributions</h2>
        {data?.length ? (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {data.map((item) => (
              <li key={item.id} className="py-4">
                <p className="text-xs uppercase tracking-wider text-gold-deep">
                  {item.contribution_type} · {item.topic}
                  {item.programme_key ? ` · ${programmeFor(item.programme_key)?.label}` : ""}
                </p>
                <h3 className="mt-1 text-lg text-navy">
                  <Link href={`/archive/contributions/${item.id}`}>{item.title}</Link>
                </h3>
                <p className="mt-1 text-xs text-slate">{contributionStatusLabel(item.visibility, item.moderation_status, item.human_authorship_attested)}</p>
                {item.moderation_reason ? <p className="mt-1 text-xs text-slate">Latest review note: {item.moderation_reason}</p> : null}
                <ArchiveMediaList parentType="perspective_contribution" parentId={item.id} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-slate">You have not created any contributions yet.</p>
        )}
      </section>
      <PerspectiveComposer lockedProgramme={programmeFor(params.programme || "")?.key} defaults={{ programme: params.programme }} />
    </>
  );
}
