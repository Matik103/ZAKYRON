import { describe, expect, it } from "vitest";
import { exploreAtlas, footerNavigation, isCurrentPath, primaryNavigation, signIn } from "./site-nav";

const headerLabels = primaryNavigation.map((link) => link.label);

describe("site navigation", () => {
  it("keeps the desktop header to the public path and the Atlas action", () => {
    expect(headerLabels).toEqual(["Human Atlas", "Human Perspectives", "Research", "How it works", "About"]);
    expect(headerLabels).not.toContain("Methodology");
    expect(headerLabels).not.toContain("Mission");
    expect(headerLabels).not.toContain("Governance");
    expect(headerLabels).not.toContain("Privacy");
    expect(headerLabels).not.toContain("Contact");
    expect(exploreAtlas.href).toBe("/atlas");
    expect(signIn.href).toBe("/account/sign-in");
  });

  it("moves institutional pages into the footer and only lists pages that exist", () => {
    const hrefs = Object.values(footerNavigation).flat().map((link) => link.href);
    expect(footerNavigation.explore.map((link) => link.label)).toEqual(["Human Atlas", "Human Archive", "Research", "How it works"]);
    expect(footerNavigation.institution.map((link) => link.label)).toEqual(["Mission", "Methodology", "Governance", "About"]);
    expect(footerNavigation.policies.map((link) => link.label)).toEqual(["Privacy", "Terms of Use", "Consent", "Security"]);
    expect(footerNavigation.connect.map((link) => link.label)).toEqual(["Contact", "Sign in", "Create an account"]);
    expect(hrefs).not.toContain("/data-protection");
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("marks a section current without treating the homepage as every page", () => {
    expect(isCurrentPath("/research/mortality", "/research")).toBe(true);
    expect(isCurrentPath("/about", "/about")).toBe(true);
    expect(isCurrentPath("/atlas", "/research")).toBe(false);
  });
});
