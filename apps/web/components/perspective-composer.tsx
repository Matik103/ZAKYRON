"use client";

import { useActionState, useMemo, useState } from "react";
import { createPerspective, updatePerspective } from "@/lib/perspectives/actions";
import { MediaAttachmentField } from "@/components/media-attachment-field";
import { CONTRIBUTION_TOPICS, fieldLabel } from "@/lib/perspectives/input";
import { EVIDENCE_KINDS, PROGRAMMES, programmeFor, type ProgrammeField } from "@/lib/programmes/taxonomy";

const control = "mt-2 min-h-12 w-full rounded-sm border border-line bg-white px-3 text-ink shadow-sm transition focus:border-navy focus:ring-2 focus:ring-navy/15";
const textarea = "mt-2 min-h-36 w-full rounded-sm border border-line bg-white p-3 text-ink shadow-sm transition focus:border-navy focus:ring-2 focus:ring-navy/15";
const CONTRIBUTION_TYPES = [
  { value: "reflection", label: "Reflection or experience", description: "Share something you have lived, observed or considered." },
  { value: "question", label: "Question", description: "Raise a question that deserves careful public thought." },
  { value: "idea", label: "Idea", description: "Introduce an idea, perspective or possible direction." },
  { value: "proposal", label: "Proposal", description: "Suggest a practical action, collaboration or change." },
] as const;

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
  proposalProblem?: string | null;
  proposalApproach?: string | null;
  proposalBeneficiaries?: string | null;
  proposalTradeoffs?: string | null;
  proposalEvidence?: string | null;
  proposalFeedback?: string | null;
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
  const [type, setType] = useState(defaults?.type || "reflection");
  const [visibility, setVisibility] = useState(defaults?.visibility || "private");
  const [title, setTitle] = useState(defaults?.title || "");
  const [body, setBody] = useState(defaults?.body || "");
  const [showPreview, setShowPreview] = useState(false);
  const selected = programmeFor(programme) ?? PROGRAMMES[0];
  const structuredFields = useMemo(
    () => type !== "reflection" || programme !== "human_voice",
    [programme, type],
  );
  const fields = structuredFields ? selected.fields : [];
  const publicSubmission = visibility === "public";
  const selectedType = CONTRIBUTION_TYPES.find((item) => item.value === type) ?? CONTRIBUTION_TYPES[0];

  return (
    <form action={action} className="mt-8 overflow-hidden rounded-md border border-line bg-white shadow-sm">
      {defaults?.id ? <input type="hidden" name="id" value={defaults.id} /> : null}
      <header className="border-b border-line bg-[#fbfaf7] px-5 py-6 sm:px-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-deep">
          {editing ? "Your contribution" : "A considered contribution"}
        </p>
        <h2 className="mt-2 text-2xl text-navy sm:text-3xl">
          {editing ? "Edit your contribution" : "Begin with what matters"}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate">
          {selected.contributionLead}
        </p>
        <ol aria-label="Contribution steps" className="mt-6 grid grid-cols-3 gap-2">
          {[
            ["01", "Choose a direction"],
            ["02", "Develop your thought"],
            ["03", "Review and share"],
          ].map(([number, label]) => (
            <li key={number} className="border-t-2 border-gold pt-2">
              <span className="block font-data text-[11px] text-gold-deep">{number}</span>
              <span className="mt-1 block text-xs text-navy">{label}</span>
            </li>
          ))}
        </ol>
      </header>

      <div className="space-y-8 px-5 py-6 sm:px-7 sm:py-8">
        <section aria-labelledby="contribution-direction">
          <div className="flex items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy text-xs text-ivory">1</span>
            <div>
              <h3 id="contribution-direction" className="text-lg text-navy">Choose a direction</h3>
              <p className="mt-1 text-sm text-slate">What kind of contribution would you like to make?</p>
            </div>
          </div>

          <fieldset className="mt-5">
            <legend className="text-sm font-medium text-navy">Contribution type</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {CONTRIBUTION_TYPES.map((item) => (
                <label
                  key={item.value}
                  className={`flex cursor-pointer gap-3 rounded-sm border p-4 transition ${type === item.value ? "border-navy bg-[#f5f1e8]" : "border-line bg-white hover:border-gold"}`}
                >
                  <input
                    type="radio"
                    name="type"
                    value={item.value}
                    checked={type === item.value}
                    onChange={() => setType(item.value)}
                    className="mt-1 size-4 accent-[#101f32]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-navy">{item.label}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-slate">{item.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-medium text-navy">
              Programme
              <select
                name="programme"
                value={programme}
                onChange={(event) => setProgramme(event.target.value)}
                className={control}
                disabled={Boolean(lockedProgramme)}
              >
                {PROGRAMMES.map((item) => (
                  <option key={item.key} value={item.key}>{item.label}</option>
                ))}
              </select>
              {lockedProgramme ? <input type="hidden" name="programme" value={programme} /> : null}
            </label>
            <label className="block text-sm font-medium text-navy">
              Specific area
              <select
                name="subcategory"
                defaultValue={defaults?.programme === programme ? defaults?.subcategory || selected.subcategories[0]?.key : selected.subcategories[0]?.key}
                className={control}
                key={selected.key}
              >
                {selected.subcategories.map((item) => (
                  <option key={item.key} value={item.key}>{item.label}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-3 border-l-2 border-gold pl-3 text-xs leading-relaxed text-slate">
            {selected.editorialNote}
          </p>
        </section>

        <div className="border-t border-line" />

        <section aria-labelledby="develop-contribution">
          <div className="flex items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy text-xs text-ivory">2</span>
            <div>
              <h3 id="develop-contribution" className="text-lg text-navy">Develop your thought</h3>
              <p className="mt-1 text-sm text-slate">Write in your own words. A clear, honest account matters more than polished language.</p>
            </div>
          </div>

          <label className="mt-5 block text-sm font-medium text-navy">
            Give your contribution a title
            <input
              name="title"
              required
              minLength={3}
              maxLength={180}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="A short title that captures the thought"
              className={control}
            />
            <span className="mt-1 block text-right text-xs text-slate">{title.length}/180</span>
          </label>

          <label className="mt-4 block text-sm font-medium text-navy">
            Your contribution
            <textarea
              name="body"
              required
              minLength={20}
              maxLength={20000}
              rows={9}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="What would you like others to understand, consider or learn?"
              className={textarea}
            />
            <span className="mt-1 block text-right text-xs text-slate">{body.length.toLocaleString()}/20,000 characters · at least 20 required</span>
          </label>

          {type === "proposal" ? (
            <fieldset className="mt-6 rounded-sm border border-line bg-[#fbfaf7] p-4 sm:p-5">
              <legend className="px-2 text-sm font-semibold text-navy">Structured proposal</legend>
              <p className="mb-4 text-xs leading-relaxed text-slate">
                A proposal is a contributor-submitted idea, not a ZAKYRON recommendation. Describe the problem, the approach and the questions you want readers to examine.
              </p>
              <div className="space-y-4">
                <label className="block text-sm font-medium text-navy">
                  Problem or opportunity
                  <textarea name="proposalProblem" required minLength={20} maxLength={6000} rows={4} defaultValue={defaults?.proposalProblem || ""} className={textarea} />
                </label>
                <label className="block text-sm font-medium text-navy">
                  Proposed approach
                  <textarea name="proposalApproach" required minLength={20} maxLength={8000} rows={4} defaultValue={defaults?.proposalApproach || ""} className={textarea} />
                </label>
                <label className="block text-sm font-medium text-navy">
                  Intended beneficiaries
                  <textarea name="proposalBeneficiaries" maxLength={4000} rows={3} defaultValue={defaults?.proposalBeneficiaries || ""} className={textarea} />
                </label>
                <label className="block text-sm font-medium text-navy">
                  Risks and trade-offs
                  <textarea name="proposalTradeoffs" maxLength={5000} rows={3} defaultValue={defaults?.proposalTradeoffs || ""} className={textarea} />
                </label>
                <label className="block text-sm font-medium text-navy">
                  Evidence and references
                  <textarea name="proposalEvidence" maxLength={4000} rows={3} defaultValue={defaults?.proposalEvidence || ""} className={textarea} />
                </label>
                <label className="block text-sm font-medium text-navy">
                  Feedback requested
                  <textarea name="proposalFeedback" maxLength={2000} rows={3} defaultValue={defaults?.proposalFeedback || ""} className={textarea} />
                </label>
              </div>
            </fieldset>
          ) : null}

          <label className="mt-4 block text-sm font-medium text-navy">
            Wider theme
            <select name="topic" defaultValue={defaults?.topic || CONTRIBUTION_TOPICS[0]} className={control}>
              {CONTRIBUTION_TOPICS.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
            </select>
            <span className="mt-1 block text-xs font-normal text-slate">A broad theme to help place this contribution in context.</span>
          </label>

          {fields.length > 0 ? (
            <fieldset className="mt-6 rounded-sm border border-line bg-[#fbfaf7] p-4 sm:p-5">
              <legend className="px-2 text-sm font-semibold text-navy">Additional context for {selected.label}</legend>
              <p className="mb-4 text-xs leading-relaxed text-slate">
                These details help readers understand the context and limits of the contribution. Complete what is relevant; not every field applies to every experience.
              </p>
              <div className="space-y-4">
                {fields.map((item) => <ProgrammeFieldInput key={item} field={item} defaults={defaults} programmeLabel={selected.label} publicSubmission={publicSubmission} />)}
              </div>
            </fieldset>
          ) : null}
        </section>

        <div className="border-t border-line" />

        <section aria-labelledby="review-share">
          <div className="flex items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy text-xs text-ivory">3</span>
            <div>
              <h3 id="review-share" className="text-lg text-navy">Review and share</h3>
              <p className="mt-1 text-sm text-slate">Choose whether to keep this for yourself or submit it for public editorial review.</p>
            </div>
          </div>

          <fieldset className="mt-5">
            <legend className="text-sm font-medium text-navy">Who can see this?</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className={`cursor-pointer rounded-sm border p-4 ${!publicSubmission ? "border-navy bg-[#f5f1e8]" : "border-line"}`}>
                <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <input type="radio" name="visibility" value="private" checked={!publicSubmission} onChange={() => setVisibility("private")} className="size-4 accent-[#101f32]" />
                  Keep private
                </span>
                <span className="mt-2 block pl-6 text-xs leading-relaxed text-slate">Only you can access this contribution in your account.</span>
              </label>
              <label className={`cursor-pointer rounded-sm border p-4 ${publicSubmission ? "border-navy bg-[#f5f1e8]" : "border-line"}`}>
                <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <input type="radio" name="visibility" value="public" checked={publicSubmission} onChange={() => setVisibility("public")} className="size-4 accent-[#101f32]" />
                  Submit for review
                </span>
                <span className="mt-2 block pl-6 text-xs leading-relaxed text-slate">A ZAKYRON human reviewer must approve it before it appears publicly.</span>
              </label>
            </div>
          </fieldset>

          {publicSubmission ? (
            <div className="mt-5 space-y-4 rounded-sm border border-gold/70 bg-[#fbfaf7] p-4 sm:p-5">
              <div>
                <p className="text-sm font-semibold text-navy">Before you submit</p>
                <p className="mt-1 text-xs leading-relaxed text-slate">
                  A reviewer decides whether the submission can be published. Your submission stays unpublished while it waits for that review.
                </p>
              </div>
              <label className="block text-sm font-medium text-navy">
                Public display name
                <input name="displayName" maxLength={120} defaultValue={defaults?.displayName || ""} className={control} placeholder="Your name or a pseudonym" />
                <span className="mt-1 block text-xs font-normal text-slate">This is the name readers will see. Do not use someone else’s identity.</span>
              </label>
              <label className="flex items-start gap-3 text-sm leading-relaxed text-ink">
                <input type="checkbox" name="confirmPublic" value="yes" required className="mt-1 size-4 accent-[#101f32]" />
                <span>I understand that a person must review and approve this contribution before publication. Submission does not grant research or AI model-training permission.</span>
              </label>
            </div>
          ) : (
            <p className="mt-4 rounded-sm bg-[#f5f1e8] p-4 text-xs leading-relaxed text-slate">
              This will be saved as a private draft. You can return to it later. Public submissions wait for staff review before they appear in Human Perspectives.
            </p>
          )}

          <div className="mt-5">
            <button
              type="button"
              onClick={() => setShowPreview((current) => !current)}
              aria-expanded={showPreview}
              className="min-h-10 text-sm font-medium text-navy underline decoration-gold underline-offset-4"
            >
              {showPreview ? "Hide preview" : "Preview your contribution"}
            </button>
            {showPreview ? (
              <article className="mt-3 rounded-sm border border-line bg-[#fbfaf7] p-5" aria-label="Contribution preview">
                <p className="text-xs uppercase tracking-wider text-gold-deep">{selected.label} · {selectedType.label}</p>
                <h4 className="mt-2 text-xl text-navy">{title || "Your title will appear here"}</h4>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-ink">{body || "Your contribution preview will appear here as you write."}</p>
                <p className="mt-4 text-xs text-slate">{publicSubmission ? "Submitted for human review · not yet public" : "Private draft · visible only to you"}</p>
              </article>
            ) : null}
          </div>
        </section>

        {editing ? null : (
          <MediaAttachmentField
            parentType="perspective_contribution"
            title="Supporting material (optional)"
            help={publicSubmission
              ? "You may attach photos, audio, video or documents. After staff approval, they appear with the published contribution on Human Perspectives."
              : "You may attach photos, audio, video or documents that support your contribution. Attachments on a private draft stay private."}
            formPending={pending}
            submissionMessage={message}
            onBusyChange={setMediaBusy}
          />
        )}

        <div className="border-t border-line pt-5">
          <p className="mb-4 text-xs leading-relaxed text-slate">{selected.privacyNote}</p>
          <button
            type="submit"
            disabled={pending || mediaBusy}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-sm bg-navy px-6 text-sm font-semibold text-ivory transition hover:bg-teal focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {pending ? "Saving your contribution…" : publicSubmission ? "Submit for human review" : editing ? "Save private changes" : "Save private draft"}
          </button>
          {message ? <p role="status" aria-live="polite" className="mt-3 rounded-sm border border-line bg-[#fbfaf7] p-3 text-sm text-navy">{message}</p> : null}
        </div>
      </div>
    </form>
  );
}

function ProgrammeFieldInput({
  field: programmeField,
  defaults,
  programmeLabel,
  publicSubmission,
}: {
  field: ProgrammeField;
  defaults?: ComposerDefaults;
  programmeLabel: string;
  publicSubmission: boolean;
}) {
  if (programmeField === "evidenceKind") {
    return (
      <label className="block text-sm font-medium text-navy">
        {fieldLabel(programmeField)}
        <select name="evidenceKind" defaultValue={defaults?.evidenceKind || ""} className={control}>
          <option value="">Choose the kind of evidence</option>
          {EVIDENCE_KINDS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        <span className="mt-1 block text-xs font-normal text-slate">
          {publicSubmission
            ? `Required for public ${programmeLabel} contributions so readers can distinguish records, estimates and official statistics.`
            : "Optional for a private draft. Required if you later submit this contribution for public review."}
        </span>
      </label>
    );
  }
  const defaultValue =
    programmeField === "sourceNote" ? defaults?.sourceNote
      : programmeField === "geographicContext" ? defaults?.geographicContext
        : programmeField === "referencesNote" ? defaults?.referencesNote
          : programmeField === "rightsNote" ? defaults?.rightsNote
            : programmeField === "uncertaintyNote" ? defaults?.uncertaintyNote
              : programmeField === "institutionalContext" ? defaults?.institutionalContext
                : defaults?.timeHorizon;
  const long = ["sourceNote", "referencesNote", "rightsNote", "uncertaintyNote", "institutionalContext"].includes(programmeField);
  return (
    <label className="block text-sm font-medium text-navy">
      {fieldLabel(programmeField)}
      {long ? (
        <textarea name={programmeField} maxLength={programmeField === "referencesNote" ? 4000 : 2000} rows={3} defaultValue={defaultValue || ""} className={textarea} />
      ) : (
        <input name={programmeField} maxLength={240} defaultValue={defaultValue || ""} className={control} />
      )}
    </label>
  );
}
