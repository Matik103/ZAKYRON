"use client";

import { useActionState, useMemo, useState } from "react";
import { createPerspective, updatePerspective } from "@/lib/perspectives/actions";
import { MediaAttachmentField } from "@/components/media-attachment-field";
import { CONTRIBUTION_TOPICS, fieldLabel } from "@/lib/perspectives/input";
import { EVIDENCE_KINDS, PROGRAMMES, programmeFor, type ProgrammeField } from "@/lib/programmes/taxonomy";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink";

export type ComposerDefaults = {
  id?: string;
  type?: string;
  title?: string;
  body?: string;
  topic?: string;
  programme?: string;
  subcategory?: string;
  visibility?: string;
  displayName?: string;
  sourceNote?: string | null;
  evidenceKind?: string | null;
  geographicContext?: string | null;
  referencesNote?: string | null;
  rightsNote?: string | null;
  uncertaintyNote?: string | null;
  institutionalContext?: string | null;
  timeHorizon?: string | null;
};

export function PerspectiveComposer({
  defaults,
  lockedProgramme,
}: {
  defaults?: ComposerDefaults;
  lockedProgramme?: string;
}) {
  const editing = Boolean(defaults?.id);
  const [message, action, pending] = useActionState(editing ? updatePerspective : createPerspective, "");
  const [mediaBusy, setMediaBusy] = useState(false);
  const [programme, setProgramme] = useState(lockedProgramme || defaults?.programme || "human_voice");
  const selected = programmeFor(programme) ?? PROGRAMMES[0];
  const fields = useMemo(() => selected.fields, [selected]);

  return (
    <form action={action} className="mt-8 space-y-5 border-t border-line pt-8">
      {defaults?.id ? <input type="hidden" name="id" value={defaults.id} /> : null}
      <h2 className="text-2xl text-navy">{editing ? "Edit this contribution" : "Create a contribution"}</h2>
      <p className="text-sm leading-relaxed text-slate">{selected.contributionLead}</p>
      <label className="block text-sm text-navy">
        Contribution type
        <select name="type" defaultValue={defaults?.type || "reflection"} className={field}>
          <option value="reflection">Reflection or experience</option>
          <option value="question">Question</option>
          <option value="idea">Idea</option>
          <option value="proposal">Proposal</option>
        </select>
      </label>
      <label className="block text-sm text-navy">
        Programme
        <select
          name="programme"
          value={programme}
          onChange={(event) => setProgramme(event.target.value)}
          className={field}
          disabled={Boolean(lockedProgramme)}
        >
          {PROGRAMMES.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      {lockedProgramme ? <input type="hidden" name="programme" value={programme} /> : null}
      <label className="block text-sm text-navy">
        Specific area
        <select name="subcategory" defaultValue={defaults?.subcategory || selected.subcategories[0]?.key} className={field} key={selected.key}>
          {selected.subcategories.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm text-navy">
        Title
        <input name="title" required minLength={3} maxLength={180} defaultValue={defaults?.title} className={field} />
      </label>
      <label className="block text-sm text-navy">
        Your contribution
        <textarea name="body" required minLength={20} maxLength={20000} rows={9} defaultValue={defaults?.body} className="mt-2 w-full border border-line bg-white p-3 text-ink" />
      </label>
      <label className="block text-sm text-navy">
        Additional topic
        <select name="topic" defaultValue={defaults?.topic || CONTRIBUTION_TOPICS[0]} className={field}>
          {CONTRIBUTION_TOPICS.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
      </label>
      {fields.map((item) => (
        <ProgrammeFieldInput key={item} field={item} defaults={defaults} />
      ))}
      <fieldset className="border border-line p-4">
        <legend className="px-2 text-sm font-medium text-navy">Who can see this?</legend>
        <label className="flex gap-3 py-2 text-sm">
          <input type="radio" name="visibility" value="private" defaultChecked={(defaults?.visibility || "private") === "private"} />
          <span>
            <strong>Only me</strong>
            <span className="block text-slate">Saved privately in your account.</span>
          </span>
        </label>
        <label className="flex gap-3 py-2 text-sm">
          <input type="radio" name="visibility" value="public" defaultChecked={defaults?.visibility === "public"} />
          <span>
            <strong>Submit for Human Perspectives</strong>
            <span className="block text-slate">A member of the ZAKYRON team reviews it before publication.</span>
          </span>
        </label>
      </fieldset>
      <label className="block text-sm text-navy">
        Public display name
        <input name="displayName" maxLength={120} defaultValue={defaults?.displayName} className={field} placeholder="A name or pseudonym" />
      </label>
      <label className="flex items-start gap-3 text-sm leading-relaxed">
        <input type="checkbox" name="confirmPublic" value="yes" className="mt-1" />
        <span>I understand that publication is subject to human review. Publication does not grant research permission or AI model-training permission.</span>
      </label>
      <label className="flex items-start gap-3 text-sm leading-relaxed">
        <input type="checkbox" name="humanAuthorship" value="yes" className="mt-1" required />
        <span>I confirm that this contribution is my own human-authored work and is not AI-generated. I understand that ZAKYRON does not publish AI-generated submissions.</span>
      </label>
      <p className="text-xs leading-relaxed text-slate">
        Private is the default. {selected.privacyNote} Human authorship is required for every contribution.
      </p>
      {editing ? null : (
        <MediaAttachmentField
          parentType="perspective_contribution"
          title="Add supporting media"
          help="Include material that helps explain your contribution. Supporting media stays private even if the contribution is later approved."
          formPending={pending}
          submissionMessage={message}
          onBusyChange={setMediaBusy}
        />
      )}
      <button type="submit" disabled={pending||mediaBusy} className="min-h-12 bg-navy px-6 text-sm text-ivory disabled:opacity-60">
        {pending ? "Saving…" : editing ? "Save changes" : "Save contribution"}
      </button>
      {message ? (
        <p role="status" className="text-sm">
          {message}
        </p>
      ) : null}
    </form>
  );
}

function ProgrammeFieldInput({ field: programmeField, defaults }: { field: ProgrammeField; defaults?: ComposerDefaults }) {
  if (programmeField === "evidenceKind") {
    return (
      <label className="block text-sm text-navy">
        {fieldLabel(programmeField)}
        <select name="evidenceKind" defaultValue={defaults?.evidenceKind || ""} className={field}>
          <option value="">Choose the kind of evidence</option>
          {EVIDENCE_KINDS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const name = programmeField;
  const defaultValue =
    programmeField === "sourceNote"
      ? defaults?.sourceNote
      : programmeField === "geographicContext"
        ? defaults?.geographicContext
        : programmeField === "referencesNote"
          ? defaults?.referencesNote
          : programmeField === "rightsNote"
            ? defaults?.rightsNote
            : programmeField === "uncertaintyNote"
              ? defaults?.uncertaintyNote
              : programmeField === "institutionalContext"
                ? defaults?.institutionalContext
                : defaults?.timeHorizon;
  const long = ["sourceNote", "referencesNote", "rightsNote", "uncertaintyNote", "institutionalContext"].includes(programmeField);
  return (
    <label className="block text-sm text-navy">
      {fieldLabel(programmeField)}
      {long ? (
        <textarea name={name} maxLength={programmeField === "referencesNote" ? 4000 : 2000} rows={4} defaultValue={defaultValue || ""} className="mt-2 w-full border border-line bg-white p-3 text-ink" />
      ) : (
        <input name={name} maxLength={240} defaultValue={defaultValue || ""} className={field} />
      )}
    </label>
  );
}
