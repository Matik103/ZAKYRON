import { describe, expect, it } from "vitest";
import { contributionStatusLabel } from "./status";

describe("contribution status labels", () => {
  it("keeps unattested private drafts labelled as private drafts", () => {
    expect(contributionStatusLabel("private", "draft", false)).toBe("Private draft");
  });

  it("keeps an unattested public submission waiting for staff review", () => {
    expect(contributionStatusLabel("public", "pending_review", false)).toBe("Waiting for human review");
  });

  it("shows the review wait after a public attested submission", () => {
    expect(contributionStatusLabel("public", "pending_review", true)).toBe("Waiting for human review");
  });
});
