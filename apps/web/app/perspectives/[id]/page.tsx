import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PerspectiveDiscussion } from "@/components/perspective-discussion";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";
import { EVIDENCE_KINDS, programmeFor, programmePath, subcategoryLabel } from "@/lib/programmes/taxonomy";

export const metadata: Metadata = { title: "Perspective" };

export default function PerspectiveDetail({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <Link href="/perspectives" className="text-sm text-navy underline decoration-gold underline-offset-4">
        ← Human Perspectives
      </Link>
      <Suspense fallback={<p className="mt-10 text-sm text-slate">Loading contribution…</p>}>
        <PerspectiveContent params={params} />
      </Suspense>
    </main>
  );
}

async function PerspectiveContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();
  const { data } = await supabase
    .from("perspective_contributions")
    .select("id,contribution_type,title,body,topic,programme_key,subcategory_key,public_display_name,source_note,evidence_kind,geographic_context,references_note,rights_note,uncertainty_note,institutional_context,time_horizon")
    .eq("id", id)
    .eq("visibility", "public")
    .eq("moderation_status", "published")
    .maybeSingle();
  if (!data) notFound();
  const programme = programmeFor(data.programme_key);
  const { data: comments } = await supabase
    .from("perspective_comments")
    .select("id,parent_comment_id,body,created_at")
    .eq("contribution_id", id)
    .eq("moderation_status", "published")
    .order("created_at", { ascending: true });
  const user = await currentUser();
  const evidence = EVIDENCE_KINDS.find((item) => item.value === data.evidence_kind)?.label;

  return (
    <>
      <p className="mt-10 text-xs uppercase tracking-wider text-gold-deep">
        {data.contribution_type} · {data.topic}
        {programme ? ` · ${programme.label}` : ""}
        {subcategoryLabel(data.programme_key, data.subcategory_key) ? ` · ${subcategoryLabel(data.programme_key, data.subcategory_key)}` : ""}
      </p>
      <h1 className="mt-3 text-4xl text-navy">{data.title}</h1>
      <p className="mt-4 text-sm text-slate">Shared by {data.public_display_name || "A ZAKYRON contributor"}</p>
      {programme ? (
        <p className="mt-3 text-sm">
          <Link href={programmePath(programme, data.subcategory_key || undefined)} className="text-navy underline decoration-gold underline-offset-4">
            More from {programme.label}
          </Link>
        </p>
      ) : null}
      <article className="mt-10 whitespace-pre-wrap border-t border-line pt-8 text-base leading-8">{data.body}</article>
      <dl className="mt-8 space-y-3 text-sm">
        {evidence ? (
          <div>
            <dt className="text-navy">Kind of evidence</dt>
            <dd className="text-slate">{evidence}. This is not a complete population statistic.</dd>
          </div>
        ) : null}
        {data.source_note ? (
          <div>
            <dt className="text-navy">Source or attribution</dt>
            <dd className="whitespace-pre-wrap text-slate">{data.source_note}</dd>
          </div>
        ) : null}
        {data.geographic_context ? (
          <div>
            <dt className="text-navy">Geographic context</dt>
            <dd className="text-slate">{data.geographic_context}</dd>
          </div>
        ) : null}
        {data.references_note ? (
          <div>
            <dt className="text-navy">References</dt>
            <dd className="whitespace-pre-wrap text-slate">{data.references_note}</dd>
          </div>
        ) : null}
        {data.rights_note ? (
          <div>
            <dt className="text-navy">Consent, ownership and preservation rights</dt>
            <dd className="whitespace-pre-wrap text-slate">{data.rights_note}</dd>
          </div>
        ) : null}
        {data.institutional_context ? (
          <div>
            <dt className="text-navy">Public institutional context</dt>
            <dd className="whitespace-pre-wrap text-slate">{data.institutional_context}</dd>
          </div>
        ) : null}
        {data.time_horizon ? (
          <div>
            <dt className="text-navy">Time horizon</dt>
            <dd className="text-slate">{data.time_horizon}</dd>
          </div>
        ) : null}
        {data.uncertainty_note ? (
          <div>
            <dt className="text-navy">What remains uncertain</dt>
            <dd className="whitespace-pre-wrap text-slate">{data.uncertainty_note}</dd>
          </div>
        ) : null}
      </dl>
      <p className="mt-12 border-t border-line pt-6 text-sm text-slate">
        Public contribution by its author. Publication does not imply ZAKYRON endorsement or research permission. Supporting media stays private.
      </p>
      <PerspectiveDiscussion contributionId={data.id} comments={comments ?? []} signedIn={Boolean(user)} />
    </>
  );
}
