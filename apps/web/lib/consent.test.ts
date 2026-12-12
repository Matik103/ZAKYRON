import { describe, expect, it } from "vitest";
import { developmentStatus } from "./content";
import { defaultConsent, setConsent } from "./consent";

describe("public preview content", () => {
  it("describes the institution as in development, without an operating service", () => {
    expect(developmentStatus).toContain("in development");
    expect(developmentStatus).toContain("not yet an operating archive");
    expect(developmentStatus).not.toMatch(/\d|%|sample person|dataset is connected/i);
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
