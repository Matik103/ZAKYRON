"use client";

import { EarthGlobe } from "@/components/earth-globe";
import { earthSky, earthStyle } from "@/lib/atlas/earth-style";
import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";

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

const EMPTY: FeatureCollection = { type: "FeatureCollection", features: [] };

function toCollection(data: Aggregate[]): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: data.map((item) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [item.center_lon, item.center_lat] as [number, number] },
      properties: { event_type: item.event_type, event_count: item.event_count, period_year: item.period_year },
    })),
  };
}

export function LivingAtlasMap({ compact = false }: { compact?: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const [mode, setMode] = useState<"pending" | "map" | "fallback">("pending");
  const [data, setData] = useState<Aggregate[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [showBirths, setShowBirths] = useState(true);
  const [showDeaths, setShowDeaths] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const dataRef = useRef(data);
  const birthsRef = useRef(showBirths);
  const deathsRef = useRef(showDeaths);
  useEffect(() => { dataRef.current = data; }, [data]);
  useEffect(() => { birthsRef.current = showBirths; }, [showBirths]);
  useEffect(() => { deathsRef.current = showDeaths; }, [showDeaths]);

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
    const host = container.current;
    if (!host) return;
    let cancelled = false;
    let frame = 0;
    let observer: ResizeObserver | null = null;
    const reveal = () => { if (!cancelled) setMode("map"); };
    const fail = () => { if (!cancelled) setMode((current) => current === "map" ? current : "fallback"); };
    const timeout = window.setTimeout(fail, 12_000);

    async function mount() {
      try {
        await import("maplibre-gl/dist/maplibre-gl.css");
        const maplibregl = await import("maplibre-gl");
        if (cancelled || !container.current) return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const instance = new maplibregl.Map({
          container: container.current,
          style: earthStyle,
          center: [18, 12],
          zoom: compact ? 1.55 : 1.7,
          minZoom: 1.05,
          maxZoom: 3.2,
          attributionControl: false,
          renderWorldCopies: false,
          pitchWithRotate: false,
          dragRotate: true,
          scrollZoom: !compact,
          fadeDuration: 0,
          canvasContextAttributes: { antialias: true },
        });
        map.current = instance;
        if (!compact) {
          instance.addControl(new maplibregl.NavigationControl({ showCompass: false, visualizePitch: false }), "top-right");
        }
        instance.on("error", (event) => {
          const message = event.error instanceof Error ? event.error.message : "";
          if (/style|WebGL|initialize/i.test(message)) fail();
        });
        instance.on("load", () => {
          instance.resize();
          instance.setSky(earthSky);
          if (!instance.getSource("zakyron-atlas-aggregates")) {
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
          }
          const source = instance.getSource("zakyron-atlas-aggregates") as GeoJSONSource | undefined;
          source?.setData(toCollection(dataRef.current));
          instance.setLayoutProperty("zakyron-birth-cells", "visibility", birthsRef.current ? "visible" : "none");
          instance.setLayoutProperty("zakyron-death-cells", "visibility", deathsRef.current ? "visible" : "none");
        });
        let shown = false;
        const tryReveal = () => {
          if (cancelled || shown || !instance.loaded() || !instance.areTilesLoaded()) return;
          shown = true;
          window.clearTimeout(timeout);
          reveal();
          if (reduced) return;
          let paused = false;
          const stop = () => {
            paused = true;
            instance.stop();
          };
          instance.on("mousedown", stop);
          instance.on("touchstart", stop);
          instance.on("wheel", stop);
          instance.on("dragstart", stop);
          const spin = () => {
            if (cancelled || paused || document.hidden) return;
            const center = instance.getCenter();
            instance.easeTo({
              center: [center.lng - 16, center.lat],
              duration: 9000,
              easing: (progress) => progress,
              essential: true,
            });
            frame = window.setTimeout(spin, 9000) as unknown as number;
          };
          frame = window.setTimeout(spin, 1200) as unknown as number;
        };
        instance.on("idle", tryReveal);
        observer = new ResizeObserver(() => instance.resize());
        observer.observe(container.current);
      } catch {
        window.clearTimeout(timeout);
        fail();
      }
    }
    void mount();
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      window.clearTimeout(frame);
      observer?.disconnect();
      map.current?.remove();
      map.current = null;
    };
  }, [compact]);

  useEffect(() => {
    const source = map.current?.getSource("zakyron-atlas-aggregates") as GeoJSONSource | undefined;
    source?.setData(toCollection(data));
  }, [data, mode]);

  useEffect(() => {
    if (!map.current?.getLayer("zakyron-birth-cells")) return;
    map.current.setLayoutProperty("zakyron-birth-cells", "visibility", showBirths ? "visible" : "none");
    map.current.setLayoutProperty("zakyron-death-cells", "visibility", showDeaths ? "visible" : "none");
  }, [showBirths, showDeaths, mode]);

  const count = data.reduce((sum, item) => sum + item.event_count, 0);
  const statusText = mode === "map"
    ? "Interactive Earth is ready. Drag to rotate. No individual archive records are shown."
    : mode === "fallback"
      ? "The interactive map could not be reached. The same graded Earth image is shown instead."
      : "Loading the interactive Earth.";
  const sourceNote = "Surface imagery is NASA Blue Marble, a public-domain satellite composite graded for ZAKYRON. It is a historical image, not a live population map, and it is not ZAKYRON archive data.";

  return (
    <section className="w-full">
      <p className="sr-only" role="status">{statusText}</p>
      <div className={`relative mx-auto aspect-square w-full ${compact ? "max-w-[36rem]" : "max-w-[42rem]"}`}>
        <div className="earth-halo pointer-events-none absolute inset-[4%] rounded-full" aria-hidden="true" />
        <div className={`zakyron-globe relative h-full w-full ${compact ? "bg-transparent" : "bg-[#101F32]"}`}>
        {mode !== "map" ? (
          <div className="absolute inset-0 z-[1] flex items-center justify-center">
            <EarthGlobe compact showCaption={false} className="max-w-none" />
          </div>
        ) : null}
        <div
          ref={container}
          className={`absolute inset-0 ${mode === "map" ? "z-[2] opacity-100" : "pointer-events-none opacity-0"}`}
          aria-hidden={mode !== "map"}
          aria-label="Interactive Earth. Drag to rotate. Public markers, when present, are privacy-protected geographic aggregates."
        />
        </div>
      </div>
      {!compact && mode === "fallback" ? (
        <p className="mx-auto mt-4 max-w-md border border-white/10 bg-[#101F32]/95 px-4 py-3 text-center text-xs leading-relaxed text-[#F5F1E8]/80">
          The interactive map could not be reached. The same graded Earth image remains visible.
        </p>
      ) : null}
      {!compact && mode === "map" && status === "ready" && data.length === 0 ? (
        <p className="mx-auto mt-4 max-w-md px-4 text-center text-xs leading-relaxed text-[#F5F1E8]/75">
          The geographic globe is active. No verified, privacy-safe ZAKYRON event aggregates are published yet.
        </p>
      ) : null}
      {!compact && mode === "map" && status === "unavailable" ? (
        <p className="mx-auto mt-4 max-w-md px-4 text-center text-xs leading-relaxed text-[#F5F1E8]/75">
          Atlas data is temporarily unavailable. The geographic map remains available.
        </p>
      ) : null}
      {!compact ? (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={showBirths} onClick={() => setShowBirths((value) => !value)} className={`min-h-10 border px-3 text-xs transition-colors ${showBirths ? "border-[#D5B77A]/70 bg-[#D5B77A]/10 text-[#8A6A31]" : "border-line text-slate"}`}>
                <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#D5B77A]" />Births
              </button>
              <button type="button" aria-pressed={showDeaths} onClick={() => setShowDeaths((value) => !value)} className={`min-h-10 border px-3 text-xs transition-colors ${showDeaths ? "border-[#4B9B91]/70 bg-[#4B9B91]/10 text-[#2F6F68]" : "border-line text-slate"}`}>
                <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#4B9B91]" />Verified deaths
              </button>
            </div>
            <p className="text-xs text-[#F5F1E8]/70">
              {status === "loading" ? "Loading Atlas data…" : status === "unavailable" ? "Data connection unavailable" : data.length ? `${data.length} protected geographic cells · ${count.toLocaleString()} approved events` : "Awaiting approved aggregate data"}
              {lastUpdated ? ` · Updated ${new Date(lastUpdated).toLocaleString()}` : ""}
            </p>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#F5F1E8]/75">Public markers represent coarse geographic aggregates only. Individual names, exact locations, record identifiers, and event dates are never exposed here. {sourceNote}</p>
          <details className="mt-4 border-t border-white/15 pt-3 text-sm">
            <summary className="cursor-pointer text-[#F5F1E8]">Data sources and methodology</summary>
            {data.length ? (
              <div className="mt-3 space-y-3 text-xs leading-relaxed text-[#F5F1E8]/75">
                {Array.from(new Map(data.map((item) => [item.source_label + item.methodology, item])).values()).map((item) => (
                  <div key={item.source_label + item.methodology}>
                    <p className="font-medium text-[#F5F1E8]">{item.source_label}</p>
                    <p>{item.methodology}</p>
                    <p>Reference years: {Array.from(new Set(data.map((entry) => entry.period_year))).sort((a, b) => a - b).join(", ")}</p>
                  </div>
                ))}
              </div>
            ) : <p className="mt-3 text-xs leading-relaxed text-[#F5F1E8]/75">No ZAKYRON event aggregates are published. When data is available, this section will identify its source, reference period, aggregation method, and update time. External population datasets are not mixed with private archive records. {sourceNote}</p>}
          </details>
        </>
      ) : (
        <>
          <p className="earth-caption mt-3 text-center text-[9px] tracking-[0.22em] text-[#d5c59e]/80">
            ONE HUMAN STORY <span className="px-1.5 text-teal-soft/90">·</span> MANY GENERATIONS
          </p>
          <div className="mt-1 text-center">
            <button type="button" className="min-h-11 px-3 text-[11px] tracking-[0.14em] text-[#d5c59e]/70 underline-offset-4 hover:text-[#d5c59e] hover:underline" aria-expanded={sourcesOpen} onClick={() => setSourcesOpen((open) => !open)}>
              Imagery sources
            </button>
            {sourcesOpen ? <p className="mx-auto max-w-sm px-4 pb-2 text-xs leading-relaxed text-[#F5F1E8]/75">{sourceNote}</p> : null}
          </div>
        </>
      )}
    </section>
  );
}
