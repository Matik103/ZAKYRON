import { describe, expect, it } from "vitest";
import { contributionStatusLabel } from "./status";

describe("contribution status labels", () => {
  it("keeps unattested private drafts labelled as private drafts", () => {
    expect(contributionStatusLabel("private", "draft", false)).toBe("Private draft");
  });

  it("asks for authorship confirmation only when an unattested row is no longer a private draft", () => {
    expect(contributionStatusLabel("public", "pending_review", false)).toBe(
      "Needs human-authorship confirmation before review or publication",
    );
  });

  it("shows the review wait after a public attested submission", () => {
    expect(contributionStatusLabel("public", "pending_review", true)).toBe("Waiting for human review");
  });
});
