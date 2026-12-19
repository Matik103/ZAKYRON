import type { Metadata } from "next";
import { ArchiveStatus } from "@/components/archive-status";

export const metadata: Metadata = {
  title: "Personal archive",
  description: "Stories, images, and recordings kept apart from public research.",
};

export default function LibraryPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Personal archive</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">Some things should be kept as they were said.</h1>
      <ArchiveStatus title="Uploads are not open">
        <p>This account cannot add photographs, recordings, or documents yet. The private store stays closed until file type, size, checksum, malware, ownership, retention, and short-lived downloads are all in place.</p>
        <p>Until then, keep the provisional record and private timeline. Do not send personal files through the contact form.</p>
      </ArchiveStatus>
      <div className="mt-6 max-w-2xl space-y-4 leading-relaxed">
        <p>Beside the structured record is the material that refuses a field: a letter, a photograph, a document, a voice. The personal archive is for that material. Its purpose is preservation of an original, with enough context that a later reader knows who made it and why it was kept.</p>
        <p>Writing stays in the contributor&apos;s words. Images and papers need an owner and a sense of what they are. Sound and moving image are originals, not prompts for a later imitation. None of these becomes public, or available to a study, or visible to a relative, merely because it was saved.</p>
        <p>That separation is the point. A story entrusted to an archive is not a donation to science. If a person later chooses a wider audience, the choice belongs to the item and can be taken back where the law and the promise of the archive allow it.</p>
        <p>Uploads are not available. The private storage bucket stays closed until a reviewed upload path can check file type, size, checksum, malware, ownership, retention, and short-lived downloads.</p>
      </div>
    </main>
  );
}
