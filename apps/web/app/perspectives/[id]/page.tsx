import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PerspectiveDiscussion } from "@/components/perspective-discussion";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";
import { EVIDENCE_KINDS, programmeFor, programmePath, subcategoryLabel } from "@/lib/programmes/taxonomy";

export const metadata: Metadata = {
  title: "Perspective",
  description: "A published contribution to Human Perspectives at ZAKYRON.",
};

export default function PerspectiveDetail({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12 sm:py-16">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate">
        <Link href="/perspectives" className="text-navy underline decoration-gold underline-offset-4 hover:decoration-teal">
          Human Perspectives
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Published contribution</span>
      </nav>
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
    .select("id,contribution_type,title,body,topic,programme_key,subcategory_key,public_display_name,published_at,source_note,evidence_kind,geographic_context,references_note,rights_note,uncertainty_note,institutional_context,time_horizon")
    .eq("id", id)
    .eq("visibility", "public")
    .eq("moderation_status", "published")
    .maybeSingle();
  if (!data) notFound();

  const programme = programmeFor(data.programme_key);
  const area = subcategoryLabel(data.programme_key, data.subcategory_key);
  const evidence = EVIDENCE_KINDS.find((item) => item.value === data.evidence_kind)?.label;
  const publishedDate = data.published_at
    ? new Intl.DateTimeFormat("en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(data.published_at))
    : null;

  const { data: comments } = await supabase
    .from("perspective_comments")
    .select("id,parent_comment_id,body,created_at")
    .eq("contribution_id", id)
    .eq("moderation_status", "published")
    .order("created_at", { ascending: true });
  const user = await currentUser();

  const hasEditorialContext = Boolean(
    evidence || data.source_note || data.geographic_context || data.references_note ||
    data.rights_note || data.institutional_context || data.time_horizon || data.uncertainty_note
  );

  return (
    <>
      <header className="mt-10 border-b border-line pb-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-gold-deep">
          <span>{programme?.label || "Human Perspectives"}</span>
          {area ? <><span aria-hidden="true">·</span><span>{area}</span></> : null}
        </div>
        <h1 className="mt-4 max-w-3xl text-3xl leading-tight text-navy sm:text-4xl md:text-5xl">{data.title}</h1>
        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate">
          <span>Shared by {data.public_display_name || "A ZAKYRON contributor"}</span>
          {publishedDate ? <><span aria-hidden="true">·</span><time dateTime={data.published_at || undefined}>{publishedDate}</time></> : null}
          <span className="inline-flex border border-line px-2.5 py-1 text-xs capitalize text-slate">{data.contribution_type}</span>
          <span className="inline-flex border border-line px-2.5 py-1 text-xs text-slate">{data.topic}</span>
        </div>
        {programme ? (
          <p className="mt-5 text-sm">
            <Link href={programmePath(programme, data.subcategory_key || undefined)} className="font-medium text-navy underline decoration-gold underline-offset-4 hover:decoration-teal">
              Explore {area ? `${area} in ` : "more from "}{programme.label}
            </Link>
          </p>
        ) : null}
      </header>

      <article className="max-w-3xl py-9 text-base leading-8 text-ink sm:text-lg sm:leading-9">
        <div className="whitespace-pre-wrap">{data.body}</div>
      </article>

      {hasEditorialContext ? (
        <section className="max-w-3xl border-y border-line py-7" aria-labelledby="context-heading">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-deep">Context and attribution</p>
          <h2 id="context-heading" className="mt-2 text-2xl text-navy">Information accompanying this contribution</h2>
          <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {evidence ? (
              <div>
                <dt className="text-sm font-semibold text-navy">Kind of evidence</dt>
                <dd className="mt-1 text-sm leading-relaxed text-slate">
                  {evidence}
                  {data.programme_key === "human_life" ? " · An individual contribution is not a complete population statistic." : ""}
                </dd>
              </div>
            ) : null}
            {data.source_note ? (
              <div>
                <dt className="text-sm font-semibold text-navy">Source or attribution</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate">{data.source_note}</dd>
              </div>
            ) : null}
            {data.geographic_context ? (
              <div>
                <dt className="text-sm font-semibold text-navy">Geographic context</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate">{data.geographic_context}</dd>
              </div>
            ) : null}
            {data.references_note ? (
              <div>
                <dt className="text-sm font-semibold text-navy">References</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate">{data.references_note}</dd>
              </div>
            ) : null}
            {data.rights_note ? (
              <div>
                <dt className="text-sm font-semibold text-navy">Consent, ownership and preservation rights</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate">{data.rights_note}</dd>
              </div>
            ) : null}
            {data.institutional_context ? (
              <div>
                <dt className="text-sm font-semibold text-navy">Public institutional context</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate">{data.institutional_context}</dd>
              </div>
            ) : null}
            {data.time_horizon ? (
              <div>
                <dt className="text-sm font-semibold text-navy">Time horizon</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate">{data.time_horizon}</dd>
              </div>
            ) : null}
            {data.uncertainty_note ? (
              <div>
                <dt className="text-sm font-semibold text-navy">What remains uncertain</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate">{data.uncertainty_note}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}

      <aside className="mt-8 max-w-3xl border-l-2 border-gold pl-5 text-sm leading-relaxed text-slate">
        This is a public contribution by its author. Publication means it has completed human editorial review; it does not imply ZAKYRON endorsement or grant research permission. Supporting source media remains private unless separately approved for public access.
      </aside>

      <PerspectiveDiscussion contributionId={data.id} comments={comments ?? []} signedIn={Boolean(user)} />
    </>
  );
}
