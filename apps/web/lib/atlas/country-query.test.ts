import { describe, expect, it } from "vitest";
import { countrySearchPlan, rankCountryMatch } from "../../../../supabase/functions/atlas-demographics/country-query";

describe("country search terms", () => {
  it("turns common short names into the saved World Bank country", () => {
    expect(countrySearchPlan("UK")).toEqual({ text: "United Kingdom" });
    expect(countrySearchPlan("USA")).toEqual({ text: "United States" });
    expect(countrySearchPlan("UAE")).toEqual({ text: "United Arab Emirates" });
    expect(countrySearchPlan("US")).toEqual({ text: "United States" });
  });

  it("keeps a two-letter fragment searchable by country name", () => {
    expect(countrySearchPlan("Po")).toEqual({ text: "Po" });
    expect(countrySearchPlan("Pa")).toEqual({ text: "Pa" });
    expect(countrySearchPlan("a")).toBeNull();
  });

  it("ranks an exact country ahead of a name that merely contains the query", () => {
    const ranked = [
      { code: "UKR", name: "Ukraine" },
      { code: "GBR", name: "United Kingdom" },
    ].sort((left, right) => rankCountryMatch("United Kingdom", left) - rankCountryMatch("United Kingdom", right));
    expect(ranked[0]?.code).toBe("GBR");
  });
});
