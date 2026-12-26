"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

type Place = { id: string; label: string; lat: number; lon: number; resultType: string; country: string; locality: string; provider?: string };

function precisionFromResult(resultType: string) {
  if (resultType === "country") return "country";
  if (resultType === "state" || resultType === "county" || resultType === "region") return "region";
  if (resultType === "address" || resultType === "street" || resultType === "exact") return "exact";
  return "city";
}

export function LocationPicker({
  place = "",
  latitude = null,
  longitude = null,
  geocodingProvider = "",
  locationKind = "event_place",
  locationPrecision = "city",
  enableCoordinates = false,
  lockLocationKind = false,
  legend = "Event location",
}: {
  place?: string;
  latitude?: number | null;
  longitude?: number | null;
  geocodingProvider?: string;
  locationKind?: string;
  locationPrecision?: string;
  enableCoordinates?: boolean;
  lockLocationKind?: boolean;
  legend?: string;
}) {
  const listId = useId();
  const abortRef = useRef<AbortController | null>(null);
  const [query, setQuery] = useState(place);
  const [selected, setSelected] = useState<Place | null>(
    latitude !== null && longitude !== null ? {
      id: "saved", label: place, lat: latitude, lon: longitude, resultType: "saved", country: "", locality: "", provider: geocodingProvider || "geoapify",
    } : null,
  );
  const [precision, setPrecision] = useState(locationPrecision);
  const [results, setResults] = useState<Place[]>([]);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  const search = useCallback(async (value = query) => {
    const next = value.trim();
    if (next.length < 3) {
      setResults([]);
      setMessage(next.length ? "Enter at least three characters to search for a place." : "");
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(`/api/places/search?q=${encodeURIComponent(next)}`, { cache: "no-store", signal: controller.signal });
      const payload = await response.json() as { results?: Place[]; error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Place search is unavailable.");
      setResults(payload.results ?? []);
      if (!(payload.results ?? []).length) setMessage("No matching places found. Try a city, region, or country name.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setMessage(error instanceof Error ? error.message : "Place search is unavailable.");
      setResults([]);
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }, [query]);

  useEffect(() => {
    if (!enableCoordinates) return;
    if (selected && query === selected.label) return;
    const next = query.trim();
    if (next.length < 3) return;
    const timer = window.setTimeout(() => { void search(next); }, 280);
    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [enableCoordinates, query, search, selected]);

  function choose(next: Place) {
    setSelected(next);
    setQuery(next.label);
    setPrecision(precisionFromResult(next.resultType));
    setResults([]);
    setMessage("Place selected. Its coordinates stay private in the archive.");
  }

  return (
    <fieldset className="space-y-3 border border-line p-4">
      <legend className="px-1 text-sm font-medium text-navy">{legend}</legend>
      <label className="block text-sm text-navy">
        Place name
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            value={query}
            onChange={(event) => { setQuery(event.target.value); setSelected(null); setResults([]); setMessage(""); }}
            onKeyDown={(event) => { if (event.key === "Escape") setResults([]); }}
            maxLength={240}
            placeholder="Start typing a city, region, or country"
            autoComplete="off"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            className="min-h-12 min-w-0 flex-1 border border-line bg-white px-3 text-ink"
          />
          {enableCoordinates ? <button type="button" onClick={() => void search()} disabled={pending} className="min-h-12 border border-navy px-4 text-sm text-navy disabled:opacity-60">{pending ? "Searching…" : "Find place"}</button> : null}
        </div>
      </label>
      {results.length > 0 ? (
        <ul id={listId} className="space-y-2" aria-label="Place suggestions">
          {results.map((result) => (
            <li key={`${result.id}-${result.label}`}>
              <button type="button" onClick={() => choose(result)} className="min-h-11 w-full border border-line bg-white px-3 py-2 text-left text-sm text-ink hover:border-gold">
                {result.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {message ? <p role="status" className="text-xs leading-relaxed text-slate">{message}</p> : null}
      {selected ? <p className="text-xs text-teal">Selected place · {selected.label}. Coordinates stay private.</p> : <p className="text-xs text-slate">{enableCoordinates ? "Suggestions appear as you type. Choose a result to attach a private map point. A place name can also be saved without coordinates." : "Place labels are available. Geographic coordinate capture will appear when the Atlas database migration is enabled."}</p>}
      {enableCoordinates ? <p className="text-[11px] leading-relaxed text-slate">Place suggestions come from Mapbox and OpenStreetMap. If Mapbox is unavailable, Geoapify is used. They are not ZAKYRON archive records.</p> : null}
      {lockLocationKind ? (
        <div className="text-sm text-navy">
          <span className="block">Location type</span>
          <p className="mt-2 min-h-12 border border-line bg-surface-secondary px-3 py-3">{locationKind === "birthplace" ? "Birthplace" : "Place of death"}</p>
          <input type="hidden" name="locationKind" value={locationKind === "birthplace" ? "birthplace" : "deathplace"} />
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
        <select name="locationPrecision" value={precision} onChange={(event) => setPrecision(event.target.value)} className="mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink">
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
        <input type="hidden" name="geocodingProvider" value={selected?.provider ?? ""} />
      </> : null}
    </fieldset>
  );
}
