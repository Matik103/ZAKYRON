"use client";

import { useState } from "react";

type Place = { id: string; label: string; lat: number; lon: number; resultType: string; country: string; locality: string };

export function LocationPicker({
  place = "",
  latitude = null,
  longitude = null,
  locationKind = "event_place",
  locationPrecision = "city",
  enableCoordinates = false,
  lockLocationKind = false,
}: {
  place?: string;
  latitude?: number | null;
  longitude?: number | null;
  locationKind?: string;
  locationPrecision?: string;
  enableCoordinates?: boolean;
  lockLocationKind?: boolean;
}) {
  const [query, setQuery] = useState(place);
  const [selected, setSelected] = useState<Place | null>(
    latitude !== null && longitude !== null ? {
      id: "saved", label: place, lat: latitude, lon: longitude, resultType: "saved", country: "", locality: "",
    } : null,
  );
  const [results, setResults] = useState<Place[]>([]);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function search() {
    if (query.trim().length < 3) {
      setMessage("Enter at least three characters to search for a place.");
      return;
    }
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(`/api/places/search?q=${encodeURIComponent(query.trim())}`, { cache: "no-store" });
      const payload = await response.json() as { results?: Place[]; error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Place search is unavailable.");
      setResults(payload.results ?? []);
      if (!(payload.results ?? []).length) setMessage("No matching places found. Try a city, region, or country name.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Place search is unavailable.");
      setResults([]);
    } finally {
      setPending(false);
    }
  }

  function choose(place: Place) {
    setSelected(place);
    setQuery(place.label);
    setResults([]);
    setMessage("Location selected. Its coordinates remain private in your archive.");
  }

  return (
    <fieldset className="space-y-3 border border-line p-4">
      <legend className="px-1 text-sm font-medium text-navy">Event location</legend>
      <label className="block text-sm text-navy">
        Place name
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input value={query} onChange={(event) => { setQuery(event.target.value); setSelected(null); }} maxLength={240} placeholder="City, region, or country" className="min-h-12 min-w-0 flex-1 border border-line bg-white px-3 text-ink" />
          {enableCoordinates ? <button type="button" onClick={search} disabled={pending} className="min-h-12 border border-navy px-4 text-sm text-navy disabled:opacity-60">{pending ? "Searching…" : "Find place"}</button> : null}
        </div>
      </label>
      {results.length > 0 ? (
        <ul className="space-y-2" aria-label="Place search results">
          {results.map((result) => (
            <li key={result.id}>
              <button type="button" onClick={() => choose(result)} className="min-h-11 w-full border border-line bg-white px-3 py-2 text-left text-sm text-ink hover:border-gold">
                {result.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {message ? <p role="status" className="text-xs leading-relaxed text-slate">{message}</p> : null}
      {selected ? <p className="text-xs text-teal">Selected geographic point · {selected.lat.toFixed(3)}, {selected.lon.toFixed(3)} (private)</p> : <p className="text-xs text-slate">{enableCoordinates ? "Choose a search result to attach private coordinates. A place label can also be saved without coordinates." : "Place labels are available. Geographic coordinate capture will appear when the Atlas database migration is enabled."}</p>}
      {lockLocationKind ? (
        <div className="text-sm text-navy">
          <span className="block">Location type</span>
          <p className="mt-2 min-h-12 border border-line bg-surface-secondary px-3 py-3">Place of death</p>
          <input type="hidden" name="locationKind" value="deathplace" />
        </div>
      ) : (
        <label className="block text-sm text-navy">What does this place represent?
          <select name="locationKind" defaultValue={locationKind} className="mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink">
            <option value="birthplace">Birthplace</option>
            <option value="deathplace">Place of death</option>
            <option value="residence">Place of residence</option>
            <option value="event_place">Place where this event happened</option>
          </select>
        </label>
      )}
      <label className="block text-sm text-navy">Location precision
        <select name="locationPrecision" defaultValue={locationPrecision} className="mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink">
          <option value="exact">Exact place</option>
          <option value="city">City</option>
          <option value="region">Region / province</option>
          <option value="country">Country</option>
          <option value="unknown">Unknown</option>
        </select>
      </label>
      <input type="hidden" name="place" value={selected?.label ?? query} />
      {enableCoordinates ? <>
        <input type="hidden" name="latitude" value={selected?.lat ?? ""} />
        <input type="hidden" name="longitude" value={selected?.lon ?? ""} />
        <input type="hidden" name="geocodingProvider" value={selected ? "geoapify" : ""} />
      </> : null}
    </fieldset>
  );
}
