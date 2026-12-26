import { describe, expect, it } from "vitest";
import {
  allowedProposalStages,
  collectionSlugFromTitle,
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
    expect(payload).not.toHaveProperty("human_authorship_attested");
    expect(payload).not.toHaveProperty("authorship_notice_version");
    expect(payload.publication_notice_version).toBeNull();
  });

  it("requires publication confirmation for public submissions and leaves authorship to staff review", () => {
    const data = form({ ...validPrivate, visibility: "public" });
    expect(validateContributionFields(readContributionFields(data), data)).toMatch(/public submission notice/);
    data.set("confirmPublic", "yes");
    expect(validateContributionFields(readContributionFields(data), data)).toBeNull();
    const payload = contributionWritePayload(readContributionFields(data), true);
    expect(payload).not.toHaveProperty("human_authorship_attested");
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

  it("requires structured proposal fields and keeps stage changes sequential", () => {
    const data = form({
      ...validPrivate,
      type: "proposal",
      title: "A careful proposal",
    });
    expect(validateContributionFields(readContributionFields(data), data)).toMatch(/problem or opportunity/);
    data.set("proposalProblem", "Communities need a careful way to compare long-term choices.");
    data.set("proposalApproach", "Publish structured proposals and examine them in public discussion.");
    expect(validateContributionFields(readContributionFields(data), data)).toBeNull();
    expect(allowedProposalStages("exploring")).toEqual(["discussing"]);
    expect(allowedProposalStages("researching")).toEqual(["discussing", "testing"]);
    expect(allowedProposalStages("concluded", true)).toContain("archived");
    expect(collectionSlugFromTitle("Careful Technology Choices")).toBe("careful-technology-choices");
  });
});
