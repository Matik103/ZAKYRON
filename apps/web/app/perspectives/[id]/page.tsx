import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PerspectiveDiscussion } from "@/components/perspective-discussion";

export const metadata: Metadata = { title: "Perspective" };

const DISCUSSION_NOTICES: Record<string, string> = {
  posted: "Your comment was posted.",
  reported: "Your report was submitted for human review.",
  "already-reported": "You have already reported this comment.",
  "report-failed": "The report could not be saved. Please try again.",
  "rate-limited": "Please wait a moment before posting another comment.",
  "not-saved": "The comment could not be saved. Discussion is available only on published contributions.",
};

export default function PerspectiveDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ discussion?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <Link href="/perspectives" className="text-sm text-navy underline decoration-gold underline-offset-4">← Human Perspectives</Link>
      <Suspense fallback={<p className="mt-10 text-sm text-slate">Loading contribution…</p>}>
        <PerspectiveContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function PerspectiveContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ discussion?: string }>;
}) {
  const { id } = await params;
  const { discussion } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return <p className="mt-10 text-sm text-slate">This contribution could not be loaded. Please try again shortly.</p>;
  }
  const { data, error } = await supabase
    .from("perspective_contributions")
    .select("id,contribution_type,title,body,topic,public_display_name")
    .eq("id", id)
    .eq("visibility", "public")
    .eq("moderation_status", "published")
    .maybeSingle();
  if (error) {
    return <p className="mt-10 text-sm text-slate">This contribution could not be loaded. Please try again shortly.</p>;
  }
  if (!data) notFound();
  const notice = discussion ? DISCUSSION_NOTICES[discussion] : null;
  return (
    <>
      <p className="mt-10 text-xs uppercase tracking-wider text-gold-deep">{data.contribution_type} · {data.topic}</p>
      <h1 className="mt-3 text-4xl text-navy">{data.title}</h1>
      <p className="mt-4 text-sm text-slate">Shared by {data.public_display_name || "A ZAKYRON contributor"}</p>
      <article className="mt-10 whitespace-pre-wrap border-t border-line pt-8 text-base leading-8">{data.body}</article>
      <p className="mt-12 border-t border-line pt-6 text-sm text-slate">Public contribution by its author. Publication does not imply ZAKYRON endorsement or research permission.</p>
      {notice ? <p role="status" className="mt-6 border border-line p-4 text-sm text-navy">{notice}</p> : null}
      <PerspectiveDiscussion perspectiveId={id} />
    </>
  );
}
