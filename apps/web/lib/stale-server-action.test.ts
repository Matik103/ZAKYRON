import { describe, expect, it } from "vitest";
import { isStaleServerAction } from "@/lib/stale-server-action";

describe("stale server actions", () => {
  it("recognizes the missing server action error from a redeploy", () => {
    const error = new Error('Server Action "40e296ac4259cc6723d16f7c07832b1bdf5974fdac" was not found on the server.');
    error.name = "UnrecognizedActionError";
    expect(isStaleServerAction(error)).toBe(true);
    expect(isStaleServerAction("failed-to-find-server-action")).toBe(true);
    expect(isStaleServerAction(new Error("Place search is unavailable."))).toBe(false);
  });
});
