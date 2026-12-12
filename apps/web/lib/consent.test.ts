import { describe, expect, it } from "vitest";
import { previewNotice, provenance } from "./content";
import { defaultConsent, setConsent } from "./consent";

describe("public preview content", () => {
  it("clearly states that the project is not operational", () => {
    expect(previewNotice).toContain("in development");
    expect(previewNotice).toContain("No personal records");
  });

  it("does not imply a dataset, reporting period, or method is connected", () => {
    expect(provenance.source).toBe("No source connected");
    expect(provenance.period).toBe("No reporting period");
    expect(provenance.method).toContain("No analytical method");
    expect(provenance.limitations).toContain("No figures are displayed");
  });
});

describe("consent", () => {
  it("starts with every permission off", () => {
    expect(Object.values(defaultConsent).every((value) => value === false)).toBe(true);
  });

  it("does not let preserve or remember turn on interact", () => {
    const preserved = setConsent(defaultConsent, "preserve", true);
    const remembered = setConsent(preserved, "remember", true);
    expect(remembered.preserve).toBe(true);
    expect(remembered.remember).toBe(true);
    expect(remembered.interact).toBe(false);
  });

  it("refuses the interact permission", () => {
    const attempted = setConsent({ ...defaultConsent, preserve: true }, "interact", true);
    expect(attempted.interact).toBe(false);
    expect(attempted.preserve).toBe(true);
  });
});
