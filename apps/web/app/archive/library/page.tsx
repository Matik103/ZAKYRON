import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArchiveMediaList } from "@/components/archive-media-list";
import { LibraryWorkspace } from "@/components/library-workspace";
import type { ArchiveMediaParent } from "@/lib/archive/media-types";
import { createSupabaseServerClient, currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Personal archive",
  description: "Stories, images, and recordings kept apart from public research.",
};

export default function LibraryPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Personal archive</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">Some things should be kept as they were said.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Private photographs, documents, audio, and video can be stored with your record. Files stay closed to the public, to research, and to relatives.</p>
      <Suspense fallback={<p className="mt-8 text-sm">Loading your personal archive…</p>}>
        <LibrarySession />
      </Suspense>
      <div className="mt-10 max-w-2xl space-y-4 leading-relaxed">
        <p>Beside the structured record is the material that refuses a field: a letter, a photograph, a document, a voice. The personal archive is for that material. Its purpose is preservation of an original, with enough context that a later reader knows who made it and why it was kept.</p>
        <p>Writing stays in the contributor&apos;s words. Images and papers need an owner and a sense of what they are. Sound and moving image are originals, not prompts for a later imitation. None of these becomes public, or available to a study, or visible to a relative, merely because it was saved.</p>
        <p>That separation is the point. A story entrusted to an archive is not a donation to science. If a person later chooses a wider audience, the choice belongs to the item and can be taken back where the law and the promise of the archive allow it.</p>
      </div>
    </main>
  );
}

async function LibrarySession() {
  const user = await currentUser();
  const supabase = user ? await createSupabaseServerClient() : null;
  if (!user) redirect("/account/sign-in?next=%2Farchive%2Flibrary");
  if (!supabase) return <p className="mt-8 text-sm">Your personal archive is temporarily unavailable.</p>;
  const record = (await supabase.from("human_records").select("id").eq("owner_user_id", user.id).maybeSingle()).data;
  const history = record
    ? (await supabase.from("consent_grants").select("purpose, decision, decided_at").eq("record_id", record.id).eq("purpose", "media").order("decided_at", { ascending: false })).data ?? []
    : [];
  const mediaConsentGranted = history[0]?.decision === "granted";
  const attachments = (await supabase
    .from("archive_media_attachments")
    .select("parent_type, parent_id")
    .eq("owner_user_id", user.id)
    .eq("scan_status", "content_checked")).data ?? [];
  const parents = [...new Map(attachments.map((item) => [`${item.parent_type}:${item.parent_id}`, item])).values()];
  return (
    <>
      <LibraryWorkspace hasRecord={Boolean(record)} mediaConsentGranted={mediaConsentGranted} />
      {parents.map((item) => (
        <ArchiveMediaList
          key={`${item.parent_type}:${item.parent_id}`}
          parentType={item.parent_type as ArchiveMediaParent}
          parentId={item.parent_id}
          title={item.parent_type.replaceAll("_", " ")}
        />
      ))}
    </>
  );
}
