import { describe, expect, it } from "vitest";
import {
  contributionWritePayload,
  searchQuery,
  validateContributionFields,
  readContributionFields,
} from "./input";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const validPrivate = {
  type: "reflection",
  title: "A human title",
  body: "This contribution has more than twenty characters.",
  topic: "Human dignity and rights",
  visibility: "private",
  programme: "human_voice",
  subcategory: "lived_experience",
};

describe("perspective input", () => {
  it("strips search wildcards and keeps a short query", () => {
    expect(searchQuery("  climate%_(),  ")).toBe("climate");
  });

  it("allows a private draft without public authorship attestation", () => {
    const data = form(validPrivate);
    expect(validateContributionFields(readContributionFields(data), data)).toBeNull();
    const payload = contributionWritePayload(readContributionFields(data), false);
    expect(payload.human_authorship_attested).toBeUndefined();
    expect(payload.authorship_notice_version).toBeUndefined();
    expect(payload.publication_notice_version).toBeNull();
  });

  it("requires human authorship and publication confirmation for public submissions", () => {
    const data = form({ ...validPrivate, visibility: "public" });
    expect(validateContributionFields(readContributionFields(data), data)).toMatch(/human-authored/);
    data.set("humanAuthorship", "yes");
    expect(validateContributionFields(readContributionFields(data), data)).toMatch(/public submission notice/);
    data.set("confirmPublic", "yes");
    expect(validateContributionFields(readContributionFields(data), data)).toBeNull();
    const payload = contributionWritePayload(readContributionFields(data), true);
    expect(payload.human_authorship_attested).toBe(true);
    expect(payload.authorship_notice_version).toBe("human-authorship-v1");
    expect(payload.publication_notice_version).toBe("human-perspectives-publication-v1");
  });

  it("requires an evidence kind for public Human Life submissions", () => {
    const data = form({
      ...validPrivate,
      type: "question",
      title: "How are deaths counted?",
      topic: "Health and wellbeing",
      visibility: "public",
      programme: "human_life",
      subcategory: "mortality",
      humanAuthorship: "yes",
      confirmPublic: "yes",
    });
    expect(validateContributionFields(readContributionFields(data), data)).toMatch(/kind of evidence/);
    data.set("evidenceKind", "official_statistic");
    expect(validateContributionFields(readContributionFields(data), data)).toBeNull();
  });
});
