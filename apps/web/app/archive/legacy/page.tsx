import type { Metadata } from "next";
import { ArchiveStatus } from "@/components/archive-status";

export const metadata: Metadata = {
  title: "Digital legacy",
  description: "What it means to leave original memories, and why a generated likeness is a different and heavier decision.",
};

export default function LegacyPage() {
  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Digital legacy</p>
      <h1 className="mt-3 max-w-3xl text-4xl text-navy">Leave what you chose to leave. Do not leave a counterfeit of yourself.</h1>
      <ArchiveStatus title="Legacy is not a service yet">
        <p>This account cannot name heirs, schedule later access, or create a generated likeness. Those decisions stay closed until the archive can say how a memory will be kept and who can still reach it.</p>
      </ArchiveStatus>
      <div className="mt-6 max-w-2xl space-y-4 leading-relaxed">
        <p>Legacy, in this archive, means original material that a person deliberately sets aside for a later time: a story, a photograph, a document, a recording, and a named sense of who may open it. It is optional. It is not the same as ordinary safekeeping, and it is not a research donation.</p>
        <p>Two decisions sit inside that idea, and they should never be collapsed. To preserve is to keep the original under rules the person understood. To remember is to let designated people open particular pieces later. Both can be declined. Neither creates a speaking stand-in for the dead.</p>
        <p>A generated likeness, if it is ever considered, would be a third decision, made in plain language, labelled as generated wherever it appeared, and bound by limits that prevent deception. It would not be consciousness, identity, or survival. ZAKYRON does not offer it. The refusal is part of the design, not a feature waiting to be switched on.</p>
        <p>The hardest part of legacy is time. Promises about storage have to survive changes of company, law, and staff. A wish that cannot be carried out should not be collected. Until the institution can say, credibly, how a memory will be kept and who can still reach it, this remains a principle rather than a service.</p>
      </div>
    </main>
  );
}
