import type { Metadata } from "next";
import { ArchiveStatus } from "@/components/archive-status";

export const metadata: Metadata = {
  title: "Family and connections",
  description: "Why family relationships provide context, not automatic access to another person's archive.",
};

export default function FamilyPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Family and connections</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">A family is part of a life. It is not a key to it.</h1>
      <ArchiveStatus title="Family sharing is not open">
        <p>There is no invitation to send from this page, and no place to enter another person&apos;s name. A family relationship does not open another person&apos;s private history.</p>
      </ArchiveStatus>
      <div className="mt-6 max-w-2xl space-y-4 leading-relaxed">
        <p>People are intelligible through the people beside them. A human archive that ignores kinship, partnership, and care leaves out important parts of a life. The mistake is to treat that kinship as permission. Being someone&apos;s child, parent, spouse, or sibling does not open their private history.</p>
        <p>Sharing is governed item by item. A letter might be shown and a medical note withheld. A photograph might be kept for one person and closed to another. The person who owns the material can see who has access and change those permissions. Disputes would need a way to be heard without handing the archive to whoever speaks first.</p>
        <p>Children require a stricter rule. A guardian may have a duty of care, but a child is not a parent&apos;s content. Age-appropriate limits, and a path for the child to take hold of their own record, are part of the design rather than a later patch. No one in a vulnerable position should be pressed to contribute so that a family story looks complete.</p>
        <p>There is no invitation to send from this page, and no place to enter another person&apos;s name. The principle has to be clear before any mechanism exists to act on it.</p>
      </div>
    </main>
  );
}
