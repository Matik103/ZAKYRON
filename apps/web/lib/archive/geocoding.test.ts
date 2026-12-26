import { describe, expect, it } from "vitest";
import { storedGeocodingProvider } from "./geocoding";

describe("stored geocoding provider", () => {
  it("keeps a typed place label manual when no coordinates were chosen", () => {
    expect(storedGeocodingProvider(null, "Lisbon", "")).toBe("manual");
    expect(storedGeocodingProvider(null, null, "")).toBeNull();
  });

  it("stores the provider that returned the selected coordinates", () => {
    expect(storedGeocodingProvider(38.72, "Lisbon", "mapbox")).toBe("mapbox");
    expect(storedGeocodingProvider(38.72, "Lisbon", "geoapify")).toBe("geoapify");
  });

  it("refuses coordinates without an allowed provider", () => {
    expect(() => storedGeocodingProvider(38.72, "Lisbon", "ipinfo")).toThrow(/suggestions/);
    expect(() => storedGeocodingProvider(38.72, "Lisbon", "")).toThrow(/suggestions/);
  });
});
