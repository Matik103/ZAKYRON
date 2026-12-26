import { describe, expect, it } from "vitest";
import { isMissingRelation } from "./schema";

describe("isMissingRelation", () => {
  it("recognises a missing PostgREST table without treating other failures as absent schema", () => {
    expect(isMissingRelation({ code: "PGRST205", message: "Could not find the table 'public.perspective_thematic_collections' in the schema cache" })).toBe(true);
    expect(isMissingRelation({ code: "42P01", message: "relation does not exist" })).toBe(true);
    expect(isMissingRelation({ code: "42501", message: "permission denied" })).toBe(false);
    expect(isMissingRelation(null)).toBe(false);
  });
});
