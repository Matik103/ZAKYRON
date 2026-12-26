export const GEOCODING_PROVIDERS = ["mapbox", "geoapify", "manual"] as const;
export type GeocodingProvider = (typeof GEOCODING_PROVIDERS)[number];

export function isGeocodingProvider(value: string): value is GeocodingProvider {
  return (GEOCODING_PROVIDERS as readonly string[]).includes(value);
}

export function storedGeocodingProvider(latitude: number | null, place: string | null, raw: string): GeocodingProvider | null {
  if (latitude === null) return place ? "manual" : null;
  const provider = raw.trim();
  if (isGeocodingProvider(provider) && provider !== "manual") return provider;
  if (provider === "manual") return "manual";
  throw new Error("Choose a place from the suggestions before saving its coordinates.");
}
