import type { Metadata } from "next";

export const metadata: Metadata = { title: "Personal archive" };

export default function LibraryPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Personal archive</p>
      <h1 className="mt-3 text-4xl text-navy">Keep personal memories apart from public knowledge.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">The archive is intended for stories, photographs, documents, and recordings that a person chooses to preserve. It is not a public social feed, and adding an item would not make it available to researchers or family members.</p>
      <section className="mt-10 border border-dashed border-line p-7">
        <p className="text-sm text-gold-deep">Archive status</p>
        <h2 className="mt-2 text-2xl text-navy">No memories or files are stored.</h2>
        <p className="mt-3 max-w-xl leading-relaxed">Uploads are disabled. Do not submit private documents, photographs, voice recordings, or family information through this preview.</p>
      </section>
      <section className="mt-10 grid gap-6 md:grid-cols-3">
        <article><h2 className="text-xl text-navy">Stories and writing</h2><p className="mt-2 text-sm leading-relaxed">Personal accounts, letters, reflections, and memories in the contributor&apos;s own words.</p></article>
        <article><h2 className="text-xl text-navy">Photographs and documents</h2><p className="mt-2 text-sm leading-relaxed">Selected images and records with clear ownership, context, and permissions.</p></article>
        <article><h2 className="text-xl text-navy">Voice and video</h2><p className="mt-2 text-sm leading-relaxed">Recorded material kept distinct from any later AI-generated interpretation.</p></article>
      </section>
    </main>
  );
}
