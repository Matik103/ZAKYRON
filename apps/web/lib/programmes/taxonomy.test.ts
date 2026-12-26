import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_SUBCATEGORY_KEYS, PROGRAMMES, resolveSubcategory } from "./taxonomy";

const migration = readFileSync(join(process.cwd(), "../../supabase/migrations/20261221000100_programme_platform_foundation.sql"), "utf8");
const docs = readFileSync(join(process.cwd(), "../../docs/product/PROGRAMME-PLATFORM-IMPLEMENTATION.md"), "utf8");

describe("programme taxonomy", () => {
  it("defines seven programmes and exactly 47 subcategory keys", () => {
    expect(PROGRAMMES).toHaveLength(7);
    expect(ALL_SUBCATEGORY_KEYS).toHaveLength(47);
    expect(new Set(ALL_SUBCATEGORY_KEYS).size).toBe(47);
  });

  it("matches every application key to the foundation migration", () => {
    for (const programme of PROGRAMMES) {
      expect(migration).toContain(`('${programme.key}'`);
      expect(docs).toContain(programme.label);
      for (const subcategory of programme.subcategories) {
        expect(migration).toContain(`'${programme.key}','${subcategory.key}'`);
      }
    }
  });

  it("resolves hyphenated lived-experience addresses to the stored subcategory key", () => {
    const voice = PROGRAMMES.find((programme) => programme.key === "human_voice");
    expect(voice).toBeTruthy();
    expect(resolveSubcategory(voice!, "lived-experience")?.key).toBe("lived_experience");
    expect(resolveSubcategory(voice!, "lived_experience")?.key).toBe("lived_experience");
  });
});
