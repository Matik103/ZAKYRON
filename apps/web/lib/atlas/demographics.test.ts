import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { latestSharedObservation } from "./demographics";

const root = process.cwd();
const route = readFileSync(join(root, "app/api/atlas/demographics/route.ts"), "utf8");
const edge = readFileSync(join(root, "../../supabase/functions/atlas-demographics/index.ts"), "utf8");
const migration = readFileSync(join(root, "../../supabase/migrations/20261215000100_atlas_demographic_snapshots.sql"), "utf8");

describe("demographic year comparison", () => {
  it("uses the latest year present in both series", () => {
    const shared = latestSharedObservation(
      [{ year: 2020, value: 10 }, { year: 2022, value: 12 }],
      [{ year: 2020, value: 8 }, { year: 2021, value: 9 }],
    );
    expect(shared).toEqual({ year: 2020, current: 10, baseline: 8 });
  });

  it("does not invent a comparison when the series do not overlap", () => {
    expect(latestSharedObservation([{ year: 2022, value: 12 }], [{ year: 2019, value: 7 }])).toBeNull();
  });
});

describe("demographic snapshot contract", () => {
  it("accepts only the three World Bank indicators and no caller-selected indicator", () => {
    for (const code of ["SP.POP.TOTL", "SP.DYN.CBRT.IN", "SP.DYN.CDRT.IN"]) {
      expect(edge).toContain(code);
      expect(route).toContain(code);
      expect(migration).toContain(code);
    }
    expect(edge).not.toContain('searchParams.get("indicator")');
    expect(route).not.toContain('searchParams.get("indicator")');
    expect(edge).toContain("api.worldbank.org/v2/country/");
  });

  it("keeps the snapshot tables closed to anon and authenticated clients", () => {
    expect(migration).toContain("enable row level security");
    expect(migration).toContain("revoke all on public.atlas_demographic_observations from public, anon, authenticated");
    expect(migration).toContain("revoke all on public.atlas_demographic_sync_state from public, anon, authenticated");
    expect(migration).toContain("grant all on public.atlas_demographic_observations to service_role");
    expect(migration).not.toContain("grant select");
  });

  it("labels a failed refresh as stale only when saved observations remain", () => {
    expect(edge).toContain("stale = true");
    expect(edge).not.toContain("stale: !fresh");
    expect(edge).toContain("if (!rows?.length) throw error");
  });

  it("marks the direct World Bank fallback as outside the database cache", () => {
    expect(route).toContain("cachedInDatabase: false");
  });
});
