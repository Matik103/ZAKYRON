"use client";

import Script from "next/script";
import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";

type Aggregate = {
  id: number;
  cell_id: string;
  event_type: "birth" | "death_report";
  period_year: number;
  event_count: number;
  center_lat: number;
  center_lon: number;
  source_label: string;
  methodology: string;
  published_at: string;
};
type FeatureCollection = {
  type: "FeatureCollection";
  features: Array<{ type: "Feature"; geometry: { type: "Point"; coordinates: [number, number] }; properties: { event_type: string; event_count: number; period_year: number } }>;
};
type MapInstance = {
  on(event: string, callback: () => void): void;
  addSource(id: string, source: { type: string; data: FeatureCollection }): void;
  getSource(id: string): { setData(data: FeatureCollection): void } | undefined;
  addLayer(layer: Record<string, unknown>): void;
  setLayoutProperty(id: string, property: string, value: string): void;
  setProjection(projection: { type: string }): void;
  remove(): void;
};
type MapLibreGlobal = { Map: new (options: Record<string, unknown>) => MapInstance };
declare global { interface Window { maplibregl?: MapLibreGlobal } }

const EMPTY: FeatureCollection = { type: "FeatureCollection", features: [] };

export function LivingAtlasMap({ compact = false }: { compact?: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapInstance | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [data, setData] = useState<Aggregate[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [showBirths, setShowBirths] = useState(true);
  const [showDeaths, setShowDeaths] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const loadAggregates = useCallback(async () => {
    try {
      const response = await fetch("/api/atlas/aggregates", { cache: "no-store" });
      if (!response.ok) throw new Error("Atlas aggregate service unavailable");
      const payload = await response.json() as { aggregates: Aggregate[]; lastUpdated: string | null };
      setData(payload.aggregates ?? []);
      setLastUpdated(payload.lastUpdated ?? null);
      setStatus("ready");
    } catch {
      setStatus("unavailable");
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void loadAggregates(), 0);
    const timer = window.setInterval(() => void loadAggregates(), 60_000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, [loadAggregates]);

  useEffect(() => {
    let active = true;
    let channel: ReturnType<ReturnType<typeof createClient>["channel"]> | null = null;
    let client: ReturnType<typeof createClient> | null = null;
    async function connectRealtime() {
      try {
        const response = await fetch("/api/atlas/config", { cache: "no-store" });
        if (!response.ok) return;
        const config = await response.json() as { url: string; anonKey: string };
        if (!active) return;
        client = createClient(config.url, config.anonKey, {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        });
        channel = client
          .channel("public-atlas-aggregate-updates")
          .on("postgres_changes", { event: "*", schema: "public", table: "public_atlas_aggregates" }, () => {
            void loadAggregates();
          })
          .subscribe();
      } catch {
        // The 60-second refresh remains the fallback when realtime is unavailable.
      }
    }
    void connectRealtime();
    return () => {
      active = false;
      if (client && channel) void client.removeChannel(channel);
    };
  }, [loadAggregates]);

  useEffect(() => {
    const stylesheetId = "maplibre-gl-stylesheet";
    if (!document.getElementById(stylesheetId)) {
      const link = document.createElement("link");
      link.id = stylesheetId;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.css";
      document.head.appendChild(link);
    }
    if (!scriptReady || !container.current || !window.maplibregl || map.current) return;
    const instance = new window.maplibregl.Map({
      container: container.current,
      style: "https://tiles.openfreemap.org/styles/dark",
      center: [12, 18],
      zoom: 1.35,
      minZoom: 1,
      maxZoom: 12,
      projection: { type: "globe" },
      attributionControl: true,
      renderWorldCopies: false,
      pitchWithRotate: false,
    });
    map.current = instance;
    instance.on("style.load", () => {
      instance.setProjection({ type: "globe" });
      instance.addSource("zakyron-atlas-aggregates", { type: "geojson", data: EMPTY });
      instance.addLayer({
        id: "zakyron-birth-cells",
        type: "circle",
        source: "zakyron-atlas-aggregates",
        filter: ["==", ["get", "event_type"], "birth"],
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["get", "event_count"], 10, 4, 100, 8, 1000, 15],
          "circle-color": "#D5B77A",
          "circle-opacity": 0.78,
          "circle-blur": 0.45,
          "circle-stroke-color": "#F5E4B8",
          "circle-stroke-width": 0.7,
          "circle-stroke-opacity": 0.65,
        },
      });
      instance.addLayer({
        id: "zakyron-death-cells",
        type: "circle",
        source: "zakyron-atlas-aggregates",
        filter: ["==", ["get", "event_type"], "death_report"],
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["get", "event_count"], 10, 4, 100, 8, 1000, 15],
          "circle-color": "#4B9B91",
          "circle-opacity": 0.8,
          "circle-blur": 0.4,
          "circle-stroke-color": "#B6E2D9",
          "circle-stroke-width": 0.7,
          "circle-stroke-opacity": 0.65,
        },
      });
      setMapLoaded(true);
    });
    return () => { instance.remove(); map.current = null; setMapLoaded(false); };
  }, [scriptReady]);

  useEffect(() => {
    const source = map.current?.getSource("zakyron-atlas-aggregates");
    if (!source) return;
    source.setData({
      type: "FeatureCollection",
      features: data.map((item) => ({
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: [item.center_lon, item.center_lat] as [number, number] },
        properties: { event_type: item.event_type, event_count: item.event_count, period_year: item.period_year },
      })),
    });
  }, [data, mapLoaded]);

  useEffect(() => {
    if (!map.current) return;
    map.current.setLayoutProperty("zakyron-birth-cells", "visibility", showBirths ? "visible" : "none");
    map.current.setLayoutProperty("zakyron-death-cells", "visibility", showDeaths ? "visible" : "none");
  }, [showBirths, showDeaths, data, mapLoaded]);

  const onReady = useCallback(() => setScriptReady(true), []);
  const count = data.reduce((sum, item) => sum + item.event_count, 0);

  return (
    <section className="w-full">
      <Script
        src="https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.js"
        strategy="afterInteractive"
        onReady={onReady}
      />
      
      <div className={`relative isolate overflow-hidden rounded-sm border border-white/10 bg-[#071321] ${compact ? "h-[21rem] sm:h-[25rem]" : "h-[30rem] md:h-[42rem]"}`}>
        <div ref={container} className="absolute inset-0" aria-label="Interactive globe showing privacy-protected ZAKYRON birth and death event aggregates" />
        {!compact && status === "ready" && data.length === 0 ? (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 mx-auto max-w-md border border-white/10 bg-[#101F32]/90 px-4 py-3 text-center text-xs leading-relaxed text-[#F5F1E8]/80 backdrop-blur">
            The geographic globe is active. No verified, privacy-safe ZAKYRON event aggregates are published yet. The map will illuminate as approved data becomes available.
          </div>
        ) : null}
        {!compact && status === "unavailable" ? (
          <div className="absolute inset-x-4 bottom-4 z-10 border border-white/10 bg-[#101F32]/95 px-4 py-3 text-center text-xs text-[#F5F1E8]/80">
            Atlas data is temporarily unavailable. The geographic map remains available.
          </div>
        ) : null}
      </div>
      {!compact ? <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={showBirths} onClick={() => setShowBirths((value) => !value)} className={`min-h-10 border px-3 text-xs transition-colors ${showBirths ? "border-[#D5B77A]/70 bg-[#D5B77A]/10 text-[#8A6A31]" : "border-line text-slate"}`}>
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#D5B77A]" />Births
          </button>
          <button type="button" aria-pressed={showDeaths} onClick={() => setShowDeaths((value) => !value)} className={`min-h-10 border px-3 text-xs transition-colors ${showDeaths ? "border-[#4B9B91]/70 bg-[#4B9B91]/10 text-[#2F6F68]" : "border-line text-slate"}`}>
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#4B9B91]" />Verified deaths
          </button>
        </div>
        <p className="text-xs text-slate">
          {status === "loading" ? "Loading Atlas data…" : status === "unavailable" ? "Data connection unavailable" : data.length ? `${data.length} protected geographic cells · ${count.toLocaleString()} approved events` : "Awaiting approved aggregate data"}
          {lastUpdated ? ` · Updated ${new Date(lastUpdated).toLocaleString()}` : ""}
        </p>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate">Public markers represent coarse geographic aggregates only. Individual names, exact locations, record identifiers, and event dates are never exposed here. Basemap © OpenStreetMap contributors · OpenFreeMap.</p>
      <details className="mt-4 border-t border-line pt-3 text-sm">
        <summary className="cursor-pointer text-navy">Data sources and methodology</summary>
        {data.length ? (
          <div className="mt-3 space-y-3 text-xs leading-relaxed text-slate">
            {Array.from(new Map(data.map((item) => [item.source_label + item.methodology, item])).values()).map((item) => (
              <div key={item.source_label + item.methodology}>
                <p className="font-medium text-navy">{item.source_label}</p>
                <p>{item.methodology}</p>
                <p>Reference years: {Array.from(new Set(data.map((entry) => entry.period_year))).sort((a, b) => a - b).join(", ")}</p>
              </div>
            ))}
          </div>
        ) : <p className="mt-3 text-xs leading-relaxed text-slate">No ZAKYRON event aggregates are published. When data is available, this section will identify its source, reference period, aggregation method, and update time. The basemap is © OpenStreetMap contributors / OpenFreeMap.</p>}
      </details>


      </> : null}
      {compact ? <p className="earth-caption mt-2 text-center text-[9px] tracking-[0.22em] text-[#d5c59e]/80">ONE HUMAN STORY <span className="px-1.5 text-teal-soft/90">·</span> MANY GENERATIONS</p> : null}
    </section>
  );
}
