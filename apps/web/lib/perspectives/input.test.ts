import { describe, expect, it } from "vitest";
import { searchQuery, validateContributionFields, readContributionFields } from "./input";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("perspective input", () => {
  it("strips search wildcards and keeps a short query", () => {
    expect(searchQuery("  climate%_(),  ")).toBe("climate");
  });

  it("requires human authorship for every contribution", () => {
    const data = form({
      type: "reflection",
      title: "A human title",
      body: "This contribution has more than twenty characters.",
      topic: "Human dignity and rights",
      visibility: "private",
      programme: "human_voice",
      subcategory: "lived_experience",
    });
    expect(validateContributionFields(readContributionFields(data), data)).toMatch(/human-authored/);
  });

  it("requires an evidence kind for public Human Life submissions", () => {
    const data = form({
      type: "question",
      title: "How are deaths counted?",
      body: "This contribution asks how mortality evidence should be described.",
      topic: "Health and wellbeing",
      visibility: "public",
      programme: "human_life",
      subcategory: "mortality",
      humanAuthorship: "yes",
      confirmPublic: "yes",
    });
    expect(validateContributionFields(readContributionFields(data), data)).toMatch(/kind of evidence/);
  });
});
