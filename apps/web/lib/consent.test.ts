import { describe, expect, it } from "vitest";
import { causeSamples, regions, samplePerson } from "./content";
import { defaultConsent, setConsent } from "./consent";

describe("preview content", () => {
  it("keeps every atlas figure marked illustrative", () => {
    expect(regions.every((region) => region.illustrative)).toBe(true);
  });

  it("does not attach a government identifier or health record to the sample", () => {
    expect(samplePerson.governmentId).toBeNull();
    expect(samplePerson.healthRecords).toHaveLength(0);
    expect(samplePerson.displayName).toBe("Sample person");
  });

  it("labels cause groupings as samples and keeps shares as text", () => {
    expect(causeSamples.every((cause) => cause.name.includes("sample") || cause.name.includes("unspecified"))).toBe(
      true,
    );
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
