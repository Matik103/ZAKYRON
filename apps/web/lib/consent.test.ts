import { describe, expect, it } from "vitest";
import { brandStatement } from "./content";
import { defaultConsent, setConsent } from "./consent";

describe("public brand language", () => {
  it("uses the approved ZAKYRON mission language", () => {
    expect(brandStatement).toContain("Every life is part of humanity's story");
    expect(brandStatement).toContain("protect the future");
    expect(brandStatement).not.toMatch(/in development|sample person|placeholder|mock data/i);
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
