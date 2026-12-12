import type { Metadata } from "next";
import { samplePerson } from "@/lib/content";

export const metadata: Metadata = { title: "Personal archive" };

export default function LibraryPage() {
  return (
    <main>
      <p className="text-sm text-gold-deep">Personal archive</p>
      <h1 className="mt-3 text-4xl text-navy">Memories kept apart from the public atlas.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">
        Stories, photographs, and recordings would each have an audience. Uploads are not accepted here.
      </p>
      <section className="mt-10">
        <h2 className="text-2xl text-navy">Stories</h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {samplePerson.archive.map((item) => (
            <li key={item.id} className="py-4">
              <p className="text-navy">{item.title}</p>
              <p className="mt-1 text-sm">{item.detail}</p>
              <p className="mt-2 text-sm text-slate">{item.kind} · {item.audience}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-10 border border-dashed border-line p-5">
        <h2 className="text-2xl text-navy">Photographs and voice</h2>
        <p className="mt-2 leading-relaxed">
          No files are stored. Add a memory when the archive can keep it privately. This preview cannot upload a photograph or a recording.
        </p>
      </section>
    </main>
  );
}
