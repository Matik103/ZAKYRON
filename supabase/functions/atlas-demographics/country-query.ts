const ALIASES: Record<string, string> = {
  uk: "United Kingdom",
  britain: "United Kingdom",
  "great britain": "United Kingdom",
  england: "United Kingdom",
  us: "United States",
  usa: "United States",
  america: "United States",
  uae: "United Arab Emirates",
  drc: "Congo, Dem. Rep.",
  "democratic republic of the congo": "Congo, Dem. Rep.",
};

export type CountrySearchPlan = {
  text: string;
};

export function countrySearchPlan(raw: string): CountrySearchPlan | null {
  const cleaned = raw.replace(/[^a-zA-Z\s'.-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  if (cleaned.length < 2) return null;
  const alias = ALIASES[cleaned.toLowerCase()];
  return { text: alias ?? cleaned };
}

export function rankCountryMatch(query: string, country: { code: string; name: string }) {
  const needle = query.trim().toLowerCase();
  const name = country.name.toLowerCase();
  const code = country.code.toLowerCase();
  if (code === needle || name === needle) return 0;
  if (name.startsWith(needle)) return 1;
  if (name.split(/[^a-z0-9]+/).some((word) => word.startsWith(needle))) return 2;
  return 3;
}
