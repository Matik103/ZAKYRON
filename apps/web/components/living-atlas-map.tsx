"use client";

import {
  ATLAS_AGGREGATE_SOURCE,
  BIRTH_COLOR,
  CLUSTER_HIT_LAYER,
  CLUSTER_INTERACTION_LAYERS,
  CLUSTER_MAX_ZOOM,
  CLUSTER_MIN_POINTS,
  CLUSTER_PROPERTIES,
  CLUSTER_RADIUS,
  DEATH_COLOR,
  REALTIME_AGGREGATE_TABLE,
  aggregateFeatureCollection,
  birthBloomAmount,
  birthBloomPaint,
  clusterBirthBloomPaint,
  clusterDeathPulsePaint,
  clusterDescription,
  deathPulseAmount,
  deathPulsePaint,
  lightLayerState,
  mixedInnerRadius,
  nextAggregateState,
  parseAggregatePayload,
  publishedYears,
  shouldAnimateBirthBloom,
  zoomScaledBlur,
  zoomScaledRadius,
} from "@/lib/atlas/aggregate-lights";
import { latestSharedObservation } from "@/lib/atlas/demographics";
import { earthSky, earthStyle } from "@/lib/atlas/earth-style";
import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent, MapMouseEvent } from "maplibre-gl";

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
type CatalogCountry = { code: string; name: string; region: string | null; latitude: number | null; longitude: number | null };
type Place = { id: string; label: string; lat: number; lon: number; resultType?: string; country?: string; locality?: string; catalog?: CatalogCountry };
type CountryProperties = { ADMIN?: string; CONTINENT?: string; ISO_A3?: string; TYPE?: string; LABEL_X?: number; LABEL_Y?: number };
type CountryFeature = { id?: string | number; properties?: CountryProperties; geometry?: GeoJSON.Geometry };
type DemographicSeries = { key: string; code: string; label: string; unit: string; source: string; lastUpdated: string | null; observations: Array<{ year: number; value: number }> };
type DemographicPayload = { country: string; provider: string; dataset: string; series: DemographicSeries[]; retrievedAt: string | null; cachedInDatabase?: boolean; stale?: boolean; note: string | null };

const EMPTY: FeatureCollection = { type: "FeatureCollection", features: [] };
const GLOBE_HOME_ZOOM = 1.25;
const GLOBE_ATLAS_ZOOM = 1.45;
let maplibreModule: Promise<[typeof import("maplibre-gl"), unknown]> | null = null;

function loadMaplibre() {
  if (!maplibreModule) {
    maplibreModule = import("maplibre-gl")
      .then(async (maplibre) => {
        await import("maplibre-gl/dist/maplibre-gl.css").catch(() => undefined);
        return [maplibre, null] as [typeof import("maplibre-gl"), unknown];
      })
      .catch((error: unknown) => {
        maplibreModule = null;
        throw error;
      });
  }
  return maplibreModule;
}

if (typeof window !== "undefined") void loadMaplibre();

const CONTINENTS = [
  { name: "Africa", center: [20, 2] as [number, number], zoom: 1.9 },
  { name: "Asia", center: [92, 31] as [number, number], zoom: 1.65 },
  { name: "Europe", center: [15, 51] as [number, number], zoom: 2.5 },
  { name: "North America", center: [-102, 42] as [number, number], zoom: 1.8 },
  { name: "South America", center: [-60, -17] as [number, number], zoom: 1.9 },
  { name: "Oceania", center: [137, -25] as [number, number], zoom: 1.8 },
];


function pointInRing(point: [number, number], ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersects = yi > point[1] !== yj > point[1]
      && point[0] < ((xj - xi) * (point[1] - yi)) / ((yj - yi) || Number.EPSILON) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function pointInCountry(point: [number, number], geometry: GeoJSON.Geometry): boolean {
  if (geometry.type === "Polygon") {
    const [outer, ...holes] = geometry.coordinates as number[][][];
    return Boolean(outer && pointInRing(point, outer) && !holes.some((ring) => pointInRing(point, ring)));
  }
  if (geometry.type === "MultiPolygon") {
    return (geometry.coordinates as number[][][][]).some(([outer, ...holes]) =>
      Boolean(outer && pointInRing(point, outer) && !holes.some((ring) => pointInRing(point, ring))),
    );
  }
  return false;
}

function visibleAggregates(data: Aggregate[], year: string, showBirths: boolean, showDeaths: boolean) {
  return aggregateFeatureCollection(data, { year, showBirths, showDeaths });
}

export function LivingAtlasMap({ compact = false }: { compact?: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const popup = useRef<import("maplibre-gl").Popup | null>(null);
  const [mode, setMode] = useState<"pending" | "map" | "fallback">("pending");
  const [data, setData] = useState<Aggregate[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [showBirths, setShowBirths] = useState(true);
  const [showDeaths, setShowDeaths] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [selectedContinent, setSelectedContinent] = useState("");
  const [selectedPoint, setSelectedPoint] = useState<[number, number] | null>(null);
  const [selectedLabel, setSelectedLabel] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<CountryProperties | null>(null);
  const [selectedCountryGeometry, setSelectedCountryGeometry] = useState<CountryFeature["geometry"] | null>(null);
  const [comparisonCountry, setComparisonCountry] = useState<{ name: string; continent: string; period: string; births: number; deaths: number; cells: number } | null>(null);
  const [demographicsState, setDemographicsState] = useState<{ country: string; status: "ready" | "unavailable"; payload?: DemographicPayload } | null>(null);
  const [demographicBaseline, setDemographicBaseline] = useState<{ country: string; name: string; series: DemographicSeries[] } | null>(null);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Place[]>([]);
  const [searchMessage, setSearchMessage] = useState("");
  const [searching, setSearching] = useState(false);
  const [selectedYear, setSelectedYear] = useState("all");
  const dataRef = useRef(data);
  const birthsRef = useRef(showBirths);
  const deathsRef = useRef(showDeaths);
  const yearRef = useRef(selectedYear);
  useEffect(() => { dataRef.current = data; }, [data]);
  useEffect(() => { birthsRef.current = showBirths; }, [showBirths]);
  useEffect(() => { deathsRef.current = showDeaths; }, [showDeaths]);
  useEffect(() => { yearRef.current = selectedYear; }, [selectedYear]);

  const years = useMemo(() => publishedYears(data), [data]);

  useEffect(() => {
    const countryCode = selectedCountry?.ISO_A3?.toUpperCase();
    if (!countryCode || !/^[A-Z]{3}$/.test(countryCode) || countryCode === "-99") return;
    const controller = new AbortController();
    fetch(`/api/atlas/demographics?country=${encodeURIComponent(countryCode)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Demographic data unavailable");
        return await response.json() as DemographicPayload;
      })
      .then((payload) => setDemographicsState({ country: countryCode, status: "ready", payload }))
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setDemographicsState({ country: countryCode, status: "unavailable" });
      });
    return () => controller.abort();
  }, [selectedCountry?.ISO_A3]);
  const selectedCountryRows = useMemo(() => {
    if (!selectedCountryGeometry) return [];
    return data.filter((item) =>
      (selectedYear === "all" || item.period_year === Number(selectedYear))
      && pointInCountry([item.center_lon, item.center_lat], selectedCountryGeometry),
    );
  }, [data, selectedCountryGeometry, selectedYear]);

  const selectedCountrySummary = useMemo(() => {
    if (!selectedCountryGeometry) return null;
    return {
      births: selectedCountryRows.filter((item) => item.event_type === "birth").reduce((sum, item) => sum + item.event_count, 0),
      deaths: selectedCountryRows.filter((item) => item.event_type === "death_report").reduce((sum, item) => sum + item.event_count, 0),
      cells: selectedCountryRows.length,
    };
  }, [selectedCountryGeometry, selectedCountryRows]);

  const countryProfile = useMemo(() => {
    if (!selectedCountryRows.length) return null;
    const representedYears = [...new Set(selectedCountryRows.map((item) => item.period_year))].sort((a, b) => a - b);
    const sourceLabels = [...new Set(selectedCountryRows.map((item) => item.source_label).filter(Boolean))];
    const methodologies = [...new Set(selectedCountryRows.map((item) => item.methodology).filter(Boolean))];
    return { representedYears, sourceLabels, methodologies };
  }, [selectedCountryRows]);

  const countryHistory = useMemo(() => {
    if (!selectedCountryGeometry) return [];
    return years.map((year) => {
      const rows = data.filter((item) => item.period_year === year && pointInCountry([item.center_lon, item.center_lat], selectedCountryGeometry));
      return {
        year,
        births: rows.filter((item) => item.event_type === "birth").reduce((sum, item) => sum + item.event_count, 0),
        deaths: rows.filter((item) => item.event_type === "death_report").reduce((sum, item) => sum + item.event_count, 0),
      };
    }).sort((a, b) => a.year - b.year);
  }, [data, selectedCountryGeometry, years]);

  function changeReferenceYear(direction: -1 | 1) {
    if (!years.length) return;
    const currentIndex = selectedYear === "all" ? years.length : years.indexOf(Number(selectedYear));
    const nextIndex = Math.max(0, Math.min(years.length - 1, currentIndex + direction));
    setSelectedYear(String(years[nextIndex]));
  }

  const loadAggregates = useCallback(async () => {
    try {
      const response = await fetch("/api/atlas/aggregates", { cache: "no-store" });
      if (!response.ok) throw new Error("Atlas aggregate service unavailable");
      const parsed = parseAggregatePayload<Aggregate>(await response.json());
      if (!parsed.ok) throw new Error("Atlas aggregate response was malformed");
      const next = nextAggregateState(dataRef.current, { ok: true, aggregates: parsed.aggregates });
      setData(next.data);
      setLastUpdated(parsed.lastUpdated);
      setStatus(next.status);
    } catch {
      setStatus(nextAggregateState(dataRef.current, { ok: false }).status);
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
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "zakyron-atlas-realtime" },
        });
        channel = client.channel("public-atlas-aggregate-updates")
          .on("postgres_changes", { event: "*", schema: "public", table: REALTIME_AGGREGATE_TABLE }, () => void loadAggregates())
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
    let observer: ResizeObserver | null = null;
    let resizeFrame = 0;
    let animationFrame = 0;
    let fallbackTimer = 0;
    let removeMotionListener = () => {};
    let mapInstance: MapLibreMap | null = null;

    const fail = () => { if (!cancelled) setMode((current) => current === "map" ? current : "fallback"); };
    let mountAttempts = 0;
    let paintWaits = 0;
    const keepTrying = () => {
      if (cancelled) return;
      if (map.current && paintWaits < 8) {
        paintWaits += 1;
        map.current.resize();
        map.current.triggerRepaint();
        fallbackTimer = window.setTimeout(keepTrying, 8_000);
        return;
      }
      fail();
    };
    fallbackTimer = window.setTimeout(keepTrying, 20_000);

    async function mount() {
      try {
        const maplibreReady = loadMaplibre();
        for (let attempt = 0; attempt < 80 && container.current && (container.current.clientWidth < 2 || container.current.clientHeight < 2); attempt += 1) {
          await new Promise<void>((resolve) => { window.requestAnimationFrame(() => resolve()); });
          if (cancelled) return;
        }
        const [maplibregl] = await maplibreReady;
        if (cancelled || !container.current) return;
        if (!container.current || container.current.clientWidth < 2 || container.current.clientHeight < 2) {
          window.setTimeout(() => { if (!cancelled) void mount(); }, 250);
          return;
        }
        const mapOptions = {
          container: container.current,
          style: earthStyle,
          center: [18, 12] as [number, number],
          zoom: compact ? GLOBE_HOME_ZOOM : GLOBE_ATLAS_ZOOM,
          minZoom: 1,
          maxZoom: 5,
          attributionControl: false as const,
          renderWorldCopies: false,
          dragRotate: false,
          dragPan: true,
          scrollZoom: !compact,
          doubleClickZoom: !compact,
          touchZoomRotate: true,
          fadeDuration: 0,
          cooperativeGestures: true,
        };
        let instance: MapLibreMap;
        try {
          instance = new maplibregl.Map({ ...mapOptions, canvasContextAttributes: { antialias: false } });
        } catch {
          instance = new maplibregl.Map({ ...mapOptions, canvasContextAttributes: { antialias: true } });
        }
        map.current = instance;
        mapInstance = instance;
        const canvas = instance.getCanvas();
        const onContextLost = (event: Event) => { event.preventDefault(); };
        const onContextRestored = () => {
          if (cancelled) return;
          instance.resize();
          instance.triggerRepaint();
        };
        canvas.addEventListener("webglcontextlost", onContextLost);
        canvas.addEventListener("webglcontextrestored", onContextRestored);
        removeMotionListener = () => {
          canvas.removeEventListener("webglcontextlost", onContextLost);
          canvas.removeEventListener("webglcontextrestored", onContextRestored);
        };
        popup.current = new maplibregl.Popup({ closeButton: true, closeOnClick: true, maxWidth: "260px", className: "zakyron-atlas-popup" });
        instance.on("error", (event) => {
          if (!instance.getCanvas() && event.error) fail();
        });
        let installingLayers = false;
        let motionBound = false;
        const applyFilters = () => {
          const state = lightLayerState({ year: yearRef.current, showBirths: birthsRef.current, showDeaths: deathsRef.current });
          for (const [id, layer] of Object.entries(state)) {
            if (!instance.getLayer(id)) continue;
            instance.setFilter(id, layer.filter as never);
            instance.setLayoutProperty(id, "visibility", layer.visibility);
          }
        };
        const startBirthBloom = () => {
          if (animationFrame || !shouldAnimateBirthBloom(window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
          const startedAt = performance.now();
          const frame = (now: number) => {
            if (cancelled) return;
            const elapsed = now - startedAt;
            const amount = birthBloomAmount(elapsed);
            const deathAmount = deathPulseAmount(elapsed);
            if (instance.getLayer("zakyron-death-glow")) {
              const deathPaint = deathPulsePaint(deathAmount, false);
              instance.setPaintProperty("zakyron-death-glow", "circle-radius", deathPaint.radius as never);
              instance.setPaintProperty("zakyron-death-glow", "circle-opacity", deathPaint.opacity);
            }
            if (instance.getLayer("zakyron-cluster-death-glow")) {
              const clusterDeathPaint = clusterDeathPulsePaint(deathAmount, false);
              instance.setPaintProperty("zakyron-cluster-death-glow", "circle-radius", clusterDeathPaint.radius as never);
              instance.setPaintProperty("zakyron-cluster-death-glow", "circle-opacity", clusterDeathPaint.opacity);
            }
            if (instance.getLayer("zakyron-birth-glow")) {
              const paint = birthBloomPaint(amount, false);
              instance.setPaintProperty("zakyron-birth-glow", "circle-radius", paint.radius as never);
              instance.setPaintProperty("zakyron-birth-glow", "circle-opacity", paint.opacity);
            }
            if (instance.getLayer("zakyron-cluster-birth-glow")) {
              const clusterPaint = clusterBirthBloomPaint(amount, false);
              instance.setPaintProperty("zakyron-cluster-birth-glow", "circle-radius", clusterPaint.radius as never);
              instance.setPaintProperty("zakyron-cluster-birth-glow", "circle-opacity", clusterPaint.opacity);
            }
            animationFrame = window.requestAnimationFrame(frame);
          };
          animationFrame = window.requestAnimationFrame(frame);
        };
        const installAtlasLayers = () => {
          if (cancelled || installingLayers) return;
          installingLayers = true;
          try {
            if (!instance.getSource(ATLAS_AGGREGATE_SOURCE)) {
              instance.addSource(ATLAS_AGGREGATE_SOURCE, {
                type: "geojson",
                data: visibleAggregates(dataRef.current, yearRef.current, birthsRef.current, deathsRef.current),
                cluster: true,
                clusterMaxZoom: CLUSTER_MAX_ZOOM,
                clusterRadius: CLUSTER_RADIUS,
                clusterMinPoints: CLUSTER_MIN_POINTS,
                clusterProperties: CLUSTER_PROPERTIES,
              });
            }
            if (!instance.getSource("zakyron-countries")) {
              instance.addSource("zakyron-countries", {
                type: "geojson",
                data: "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_110m_admin_0_countries.geojson",
                promoteId: "ADM0_A3",
              });
            }
            if (!instance.getLayer("zakyron-country-fill")) {
              instance.addLayer({
                id: "zakyron-country-fill", type: "fill", source: "zakyron-countries",
                paint: {
                  "fill-color": ["case", ["boolean", ["feature-state", "selected"], false], "#E2BD72", "#263A31"],
                  "fill-opacity": ["case", ["boolean", ["feature-state", "selected"], false], 0.2, 0.18],
                },
              });
              instance.addLayer({
                id: "zakyron-country-borders", type: "line", source: "zakyron-countries",
                paint: { "line-color": "#C7A66C", "line-opacity": 0.36, "line-width": ["interpolate", ["linear"], ["zoom"], 1, 0.3, 4, 0.72, 6, 1.05] },
              });
            }
            const initial = lightLayerState({ year: yearRef.current, showBirths: birthsRef.current, showDeaths: deathsRef.current });
            const still = birthBloomPaint(0, true);
            const deathStill = deathPulsePaint(0, true);
            const clusterDeathStill = clusterDeathPulsePaint(0, true);
            const addLight = (id: string, paint: Record<string, unknown>) => {
              if (instance.getLayer(id)) return;
              const layer = initial[id];
              instance.addLayer({
                id, type: "circle", source: ATLAS_AGGREGATE_SOURCE,
                filter: (layer?.filter ?? ["all"]) as never,
                layout: { visibility: layer?.visibility ?? "visible" },
                paint: paint as never,
              });
            };
            addLight("zakyron-birth-glow", { "circle-radius": still.radius, "circle-color": BIRTH_COLOR, "circle-opacity": still.opacity, "circle-blur": zoomScaledBlur(0.62, 0.78) });
            addLight("zakyron-death-glow", { "circle-radius": deathStill.radius, "circle-color": DEATH_COLOR, "circle-opacity": deathStill.opacity, "circle-blur": zoomScaledBlur(0.58, 0.74) });
            addLight("zakyron-birth-cells", { "circle-radius": zoomScaledRadius("event_count", 3.6, 6.8), "circle-color": BIRTH_COLOR, "circle-opacity": 1, "circle-stroke-color": "#FFF0C6", "circle-stroke-width": 1.25, "circle-stroke-opacity": 1 });
            addLight("zakyron-death-cells", { "circle-radius": zoomScaledRadius("event_count", 3.6, 6.8), "circle-color": DEATH_COLOR, "circle-opacity": 1, "circle-stroke-color": "#D7FFF1", "circle-stroke-width": 1.25, "circle-stroke-opacity": 1 });
            addLight("zakyron-cluster-death-glow", { "circle-radius": clusterDeathStill.radius, "circle-color": DEATH_COLOR, "circle-opacity": clusterDeathStill.opacity, "circle-blur": zoomScaledBlur(0.5, 0.66) });
            addLight("zakyron-cluster-birth-glow", { "circle-radius": clusterBirthBloomPaint(0, true).radius, "circle-color": BIRTH_COLOR, "circle-opacity": clusterBirthBloomPaint(0, true).opacity, "circle-blur": zoomScaledBlur(0.5, 0.64) });
            addLight("zakyron-cluster-death-core", { "circle-radius": zoomScaledRadius("death_count", 5.6, 8.8), "circle-color": DEATH_COLOR, "circle-opacity": 1, "circle-stroke-color": "#D7FFF1", "circle-stroke-width": 1.35, "circle-stroke-opacity": 1, "circle-translate": ["case", [">", ["coalesce", ["get", "birth_count"], 0], 0], [3, 0], [0, 0]] });
            addLight("zakyron-cluster-birth-core", { "circle-radius": mixedInnerRadius("birth_count", "death_count", 3.8, 6.8), "circle-color": BIRTH_COLOR, "circle-opacity": 1, "circle-stroke-color": "#FFF0C6", "circle-stroke-width": 1.35, "circle-stroke-opacity": 1, "circle-translate": ["case", [">", ["coalesce", ["get", "death_count"], 0], 0], [-3, 0], [0, 0]] });
            addLight(CLUSTER_HIT_LAYER, { "circle-radius": 18, "circle-color": "#F5F1E8", "circle-opacity": 0 });
            if (!instance.getSource("zakyron-selected-location")) {
              instance.addSource("zakyron-selected-location", { type: "geojson", data: EMPTY });
              instance.addLayer({
                id: "zakyron-selected-location-halo", type: "circle", source: "zakyron-selected-location",
                paint: { "circle-radius": 13, "circle-color": "#FFC85F", "circle-opacity": 0.22, "circle-stroke-width": 1.25, "circle-stroke-color": "#FFC85F" },
              });
              instance.addLayer({
                id: "zakyron-selected-location-dot", type: "circle", source: "zakyron-selected-location",
                paint: { "circle-radius": 5, "circle-color": "#F5F1E8", "circle-stroke-color": "#101F32", "circle-stroke-width": 2 },
              });
            }
            applyFilters();
            if (!motionBound) {
              motionBound = true;
              const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
              const onMotionChange = () => {
                if (!shouldAnimateBirthBloom(motionQuery.matches)) {
                  window.cancelAnimationFrame(animationFrame);
                  animationFrame = 0;
                  if (instance.getLayer("zakyron-birth-glow")) {
                    const reduced = birthBloomPaint(0, true);
                    instance.setPaintProperty("zakyron-birth-glow", "circle-radius", reduced.radius as never);
                    instance.setPaintProperty("zakyron-birth-glow", "circle-opacity", reduced.opacity);
                  }
                  if (instance.getLayer("zakyron-cluster-birth-glow")) {
                    const reducedCluster = clusterBirthBloomPaint(0, true);
                    instance.setPaintProperty("zakyron-cluster-birth-glow", "circle-radius", reducedCluster.radius as never);
                    instance.setPaintProperty("zakyron-cluster-birth-glow", "circle-opacity", reducedCluster.opacity);
                  }
                  if (instance.getLayer("zakyron-death-glow")) {
                    const reducedDeath = deathPulsePaint(0, true);
                    instance.setPaintProperty("zakyron-death-glow", "circle-radius", reducedDeath.radius as never);
                    instance.setPaintProperty("zakyron-death-glow", "circle-opacity", reducedDeath.opacity);
                  }
                  if (instance.getLayer("zakyron-cluster-death-glow")) {
                    const reducedClusterDeath = clusterDeathPulsePaint(0, true);
                    instance.setPaintProperty("zakyron-cluster-death-glow", "circle-radius", reducedClusterDeath.radius as never);
                    instance.setPaintProperty("zakyron-cluster-death-glow", "circle-opacity", reducedClusterDeath.opacity);
                  }
                  return;
                }
                startBirthBloom();
              };
              motionQuery.addEventListener("change", onMotionChange);
              const removeCanvasListeners = removeMotionListener;
              removeMotionListener = () => {
                removeCanvasListeners();
                motionQuery.removeEventListener("change", onMotionChange);
              };
            }
            if (shouldAnimateBirthBloom(window.matchMedia("(prefers-reduced-motion: reduce)").matches)) startBirthBloom();
            bindMapInteractions();
          } catch (error) {
            console.error(error);
          } finally {
            installingLayers = false;
          }
        };
        const showAggregate = (event: MapLayerMouseEvent, type: "birth" | "death_report") => {
          const properties = event.features?.[0]?.properties ?? {};
          const count = Number(properties.event_count ?? 0);
          const year = Number(properties.period_year ?? 0);
          popup.current?.setLngLat(event.lngLat).setHTML(
            `<div class="atlas-popup-content"><strong>${type === "birth" ? "New life" : "Verified deaths"}</strong><p>${count.toLocaleString()} approved events in this protected geographic cell.</p><span>Reference year: ${year}</span><small>Aggregated data only. No individual records are displayed.</small></div>`,
          ).addTo(instance);
        };
        const onBirthClick = (event: MapLayerMouseEvent) => showAggregate(event, "birth");
        const onDeathClick = (event: MapLayerMouseEvent) => showAggregate(event, "death_report");
        const onClusterClick = (event: MapLayerMouseEvent) => {
          if (event.originalEvent.defaultPrevented) return;
          event.originalEvent.preventDefault();
          const feature = event.features?.[0];
          const properties = feature?.properties ?? {};
          const clusterId = Number(properties.cluster_id);
          const geometry = feature?.geometry;
          const center: [number, number] = geometry?.type === "Point"
            ? [Number(geometry.coordinates[0]), Number(geometry.coordinates[1])]
            : [event.lngLat.lng, event.lngLat.lat];
          popup.current?.setLngLat(event.lngLat).setHTML(
            `<div class="atlas-popup-content"><strong>Protected cells</strong><p>${clusterDescription(Number(properties.birth_count ?? 0), Number(properties.death_count ?? 0))}</p><small>Move closer to separate the aggregate cells. No individual records are displayed.</small></div>`,
          ).addTo(instance);
          const source = instance.getSource(ATLAS_AGGREGATE_SOURCE) as GeoJSONSource | undefined;
          if (!source || !Number.isFinite(clusterId)) return;
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          void source.getClusterExpansionZoom(clusterId).then((zoom) => {
            if (cancelled) return;
            instance.easeTo({ center, zoom: Math.min(zoom, instance.getMaxZoom()), duration: reduced ? 0 : 700, essential: true });
          }).catch(() => undefined);
        };
        const onCountryClick = (event: MapLayerMouseEvent) => {
          const feature = event.features?.[0] as CountryFeature | undefined;
          const properties = feature?.properties;
          if (!feature || !properties?.ADMIN || feature.id === undefined) return;
          const mapWithSelection = instance as MapLibreMap & { __selectedCountryId?: string | number };
          if (mapWithSelection.__selectedCountryId !== undefined) {
            instance.setFeatureState({ source: "zakyron-countries", id: mapWithSelection.__selectedCountryId }, { selected: false });
          }
          mapWithSelection.__selectedCountryId = feature.id;
          instance.setFeatureState({ source: "zakyron-countries", id: feature.id }, { selected: true });
          setSelectedCountry(properties);
          setSelectedCountryGeometry(feature.geometry ?? null);
          setSelectedContinent(properties.CONTINENT ?? "");
          setSelectedLabel(properties.ADMIN);
          const countryCenter: [number, number] = [Number(properties.LABEL_X ?? event.lngLat.lng), Number(properties.LABEL_Y ?? event.lngLat.lat)];
          instance.stop();
          instance.flyTo({ center: countryCenter, zoom: Math.max(instance.getZoom(), 3.2), duration: 1100, essential: true });
          setSelectedPoint(countryCenter);
          popup.current?.setLngLat(event.lngLat).setHTML(
            `<div class="atlas-popup-content"><strong>${String(properties.ADMIN).replace(/[&<>"]/g, "")}</strong><p>${String(properties.CONTINENT ?? "World region")}</p><small>Country boundary reference from Natural Earth. No ZAKYRON person-level records are shown.</small></div>`,
          ).addTo(instance);
        };
        const onPointer = () => { instance.getCanvas().style.cursor = "pointer"; };
        const onPointerClear = () => { instance.getCanvas().style.cursor = ""; };
        const onMapClick = (event: MapMouseEvent) => {
          const interactive = ["zakyron-country-fill", "zakyron-birth-cells", "zakyron-death-cells", ...CLUSTER_INTERACTION_LAYERS]
            .filter((id) => instance.getLayer(id));
          const hits = interactive.length ? instance.queryRenderedFeatures(event.point, { layers: interactive }) : [];
          if (hits.length) return;
          const coordinates: [number, number] = [Number(event.lngLat.lng.toFixed(5)), Number(event.lngLat.lat.toFixed(5))];
          setSelectedPoint(coordinates);
          setSelectedLabel("Selected map location");
          setSelectedContinent("");
          setSelectedCountry(null);
          setSelectedCountryGeometry(null);
          const mapWithSelection = instance as MapLibreMap & { __selectedCountryId?: string | number };
          if (mapWithSelection.__selectedCountryId !== undefined) {
            instance.setFeatureState({ source: "zakyron-countries", id: mapWithSelection.__selectedCountryId }, { selected: false });
            delete mapWithSelection.__selectedCountryId;
          }
          const source = instance.getSource("zakyron-selected-location") as GeoJSONSource | undefined;
          source?.setData({
            type: "FeatureCollection",
            features: [{ type: "Feature", geometry: { type: "Point", coordinates }, properties: {} }],
          });
          popup.current?.setLngLat(event.lngLat).setHTML(
            `<div class="atlas-popup-content"><strong>Selected location</strong><p>${coordinates[1].toFixed(5)}°, ${coordinates[0].toFixed(5)}°</p><small>This is a temporary map selection. It is not a saved archive record.</small></div>`,
          ).addTo(instance);
        };
        const bindMapInteractions = () => {
          const listen = (type: "click" | "mouseenter" | "mouseleave", layer: string, handler: (event: MapLayerMouseEvent) => void) => {
            instance.off(type, layer, handler);
            instance.on(type, layer, handler);
          };
          listen("click", "zakyron-country-fill", onCountryClick);
          listen("mouseenter", "zakyron-country-fill", onPointer);
          listen("mouseleave", "zakyron-country-fill", onPointerClear);
          listen("click", "zakyron-birth-cells", onBirthClick);
          listen("click", "zakyron-death-cells", onDeathClick);
          for (const layer of CLUSTER_INTERACTION_LAYERS) listen("click", layer, onClusterClick);
          for (const layer of ["zakyron-birth-cells", "zakyron-death-cells", ...CLUSTER_INTERACTION_LAYERS]) {
            listen("mouseenter", layer, onPointer);
            listen("mouseleave", layer, onPointerClear);
          }
          instance.off("click", onMapClick);
          instance.on("click", onMapClick);
        };
        let revealed = false;
        const revealMap = () => {
          if (cancelled || revealed) return;
          revealed = true;
          if (instance.getProjection()?.type !== "globe") instance.setProjection({ type: "globe" });
          instance.resize();
          instance.setSky(earthSky);
          installAtlasLayers();
          resizeFrame = window.requestAnimationFrame(() => {
            if (!cancelled) {
              instance.resize();
              window.requestAnimationFrame(() => { if (!cancelled) instance.resize(); });
            }
          });
          const showPaintedGlobe = () => {
            if (cancelled) return;
            window.clearTimeout(fallbackTimer);
            setMode("map");
          };
          instance.once("render", () => {
            window.requestAnimationFrame(showPaintedGlobe);
          });
          instance.triggerRepaint();
        };
        instance.on("style.load", () => {
          if (cancelled) return;
          window.cancelAnimationFrame(animationFrame);
          animationFrame = 0;
          revealMap();
        });
        instance.on("load", revealMap);
        if (instance.isStyleLoaded() || instance.loaded()) revealMap();
        observer = new ResizeObserver(() => {
          if (!cancelled) instance.resize();
        });
        const resizeTarget = container.current;
        if (resizeTarget) observer.observe(resizeTarget);
        window.setTimeout(() => { if (!cancelled) instance.resize(); }, 120);
      } catch {
        if (!cancelled && mountAttempts < 2) {
          mountAttempts += 1;
          map.current?.remove();
          map.current = null;
          window.setTimeout(() => { if (!cancelled) void mount(); }, 300);
          return;
        }
        window.clearTimeout(fallbackTimer);
        fail();
      }
    }
    void mount();
    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      window.cancelAnimationFrame(resizeFrame);
      window.cancelAnimationFrame(animationFrame);
      removeMotionListener();
      observer?.disconnect();
      popup.current?.remove();
      mapInstance?.remove();
      map.current = null;
    };
  }, [compact]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const source = instance.getSource(ATLAS_AGGREGATE_SOURCE) as GeoJSONSource | undefined;
    source?.setData(visibleAggregates(data, selectedYear, showBirths, showDeaths));
    const state = lightLayerState({ year: selectedYear, showBirths, showDeaths });
    for (const [id, layer] of Object.entries(state)) {
      if (!instance.getLayer(id)) continue;
      instance.setFilter(id, layer.filter as never);
      instance.setLayoutProperty(id, "visibility", layer.visibility);
    }
  }, [data, selectedYear, showBirths, showDeaths, mode]);

  function goToContinent(name: string) {
    const continent = CONTINENTS.find((item) => item.name === name);
    if (!continent || !map.current) return;
    map.current.stop();
    map.current.flyTo({ center: continent.center, zoom: continent.zoom, duration: 1400, essential: true });
    setSelectedContinent(name);
    setSelectedCountry(null);
    setSelectedCountryGeometry(null);
    const mapWithSelection = map.current as MapLibreMap & { __selectedCountryId?: string | number };
    if (mapWithSelection.__selectedCountryId !== undefined) {
      map.current.setFeatureState({ source: "zakyron-countries", id: mapWithSelection.__selectedCountryId }, { selected: false });
      delete mapWithSelection.__selectedCountryId;
    }
    setSelectedPoint(continent.center);
    setSelectedLabel(name);
    const source = map.current.getSource("zakyron-selected-location") as GeoJSONSource | undefined;
    source?.setData({
      type: "FeatureCollection",
      features: [{ type: "Feature", geometry: { type: "Point", coordinates: continent.center }, properties: {} }],
    });
    popup.current?.remove();
  }

  function resetGlobe() {
    map.current?.stop();
    map.current?.flyTo({ center: [18, 12], zoom: compact ? GLOBE_HOME_ZOOM : GLOBE_ATLAS_ZOOM, duration: 1100, essential: true });
    setSelectedContinent("");
    setSelectedCountry(null);
    setSelectedCountryGeometry(null);
    const mapWithSelection = map.current as (MapLibreMap & { __selectedCountryId?: string | number }) | null;
    if (mapWithSelection?.__selectedCountryId !== undefined) {
      map.current?.setFeatureState({ source: "zakyron-countries", id: mapWithSelection.__selectedCountryId }, { selected: false });
      delete mapWithSelection.__selectedCountryId;
    }
    setSelectedPoint(null);
    setSelectedLabel("");
    const source = map.current?.getSource("zakyron-selected-location") as GeoJSONSource | undefined;
    source?.setData(EMPTY);
    popup.current?.remove();
  }

  function selectCatalogCountry(country: CatalogCountry) {
    const coordinates: [number, number] | null = country.longitude != null && country.latitude != null ? [country.longitude, country.latitude] : null;
    if (coordinates && map.current) {
      map.current.stop();
      map.current.flyTo({ center: coordinates, zoom: 3.2, duration: 1200, essential: true });
      setSelectedPoint(coordinates);
      const source = map.current.getSource("zakyron-selected-location") as GeoJSONSource | undefined;
      source?.setData({
        type: "FeatureCollection",
        features: [{ type: "Feature", geometry: { type: "Point", coordinates }, properties: {} }],
      });
    }
    const mapWithSelection = map.current as (MapLibreMap & { __selectedCountryId?: string | number }) | null;
    if (mapWithSelection?.__selectedCountryId !== undefined) {
      map.current?.setFeatureState({ source: "zakyron-countries", id: mapWithSelection.__selectedCountryId }, { selected: false });
    }
    if (mapWithSelection) {
      map.current?.setFeatureState({ source: "zakyron-countries", id: country.code }, { selected: true });
      mapWithSelection.__selectedCountryId = country.code;
    }
    setSelectedCountry({ ADMIN: country.name, ISO_A3: country.code, CONTINENT: country.region ?? "" });
    setSelectedLabel(country.name);
    setSelectedContinent("");
    setSelectedCountryGeometry(null);
    setSearchResults([]);
    setSearchMessage("Showing the saved World Bank reference for this country. It is not a ZAKYRON archive record.");
    popup.current?.remove();
  }

  const searchPlaces = useCallback(async () => {
    const value = query.trim();
    if (value.length < 2) {
      setSearchMessage("Enter at least two characters.");
      return;
    }
    setSearching(true);
    setSearchMessage("");
    try {
      const catalogResponse = await fetch(`/api/atlas/demographics?q=${encodeURIComponent(value)}&v=2`, { cache: "no-store" });
      const catalog = await catalogResponse.json().catch(() => ({})) as { countries?: CatalogCountry[]; error?: string };
      const countries = catalogResponse.ok ? catalog.countries ?? [] : [];
      if (countries.length) {
        setSearchResults(countries.map((country) => ({
          id: country.code,
          label: country.region ? `${country.name} · ${country.region}` : country.name,
          lat: country.latitude ?? 0,
          lon: country.longitude ?? 0,
          catalog: country,
        })));
        setSearchMessage("Saved World Bank country references. These are not ZAKYRON archive records.");
        return;
      }
      const response = await fetch(`/api/places/search?q=${encodeURIComponent(value)}`, { cache: "no-store", credentials: "same-origin" });
      const payload = await response.json().catch(() => ({})) as { results?: Place[]; error?: string };
      if (response.status === 401) {
        setSearchResults([]);
        setSearchMessage(catalogResponse.ok ? "No saved country matches that name. Sign in to search for a city." : "Country search is unavailable. Sign in to search for a city.");
        return;
      }
      if (!response.ok) throw new Error(payload.error ?? catalog.error ?? "Place search is unavailable.");
      setSearchResults(payload.results ?? []);
      if (!payload.results?.length) setSearchMessage(catalogResponse.ok ? "No matching country or place was found." : (catalog.error ?? "Country search is unavailable."));
    } catch (error) {
      setSearchResults([]);
      setSearchMessage(error instanceof Error ? error.message : "Search is unavailable.");
    } finally {
      setSearching(false);
    }
  }, [query]);

  useEffect(() => {
    if (query.trim().length < 2) return;
    const timer = window.setTimeout(() => { void searchPlaces(); }, 280);
    return () => window.clearTimeout(timer);
  }, [query, searchPlaces]);

  function selectPlace(place: Place) {
    const coordinates: [number, number] = [place.lon, place.lat];
    map.current?.stop();
    map.current?.flyTo({ center: coordinates, zoom: 3.2, duration: 1300, essential: true });
    setSelectedPoint(coordinates);
    setSelectedLabel(place.label);
    setSelectedContinent("");
    setSelectedCountry(null);
    setSelectedCountryGeometry(null);
    const mapWithSelection = map.current as (MapLibreMap & { __selectedCountryId?: string | number }) | null;
    if (mapWithSelection?.__selectedCountryId !== undefined) {
      map.current?.setFeatureState({ source: "zakyron-countries", id: mapWithSelection.__selectedCountryId }, { selected: false });
      delete mapWithSelection.__selectedCountryId;
    }
    setSearchResults([]);
    setSearchMessage("Location selected for exploration. This does not create or expose a personal archive record.");
    const source = map.current?.getSource("zakyron-selected-location") as GeoJSONSource | undefined;
    source?.setData({
      type: "FeatureCollection",
      features: [{ type: "Feature", geometry: { type: "Point", coordinates }, properties: {} }],
    });
    popup.current?.setLngLat(coordinates).setHTML(
      `<div class="atlas-popup-content"><strong>${place.label.replace(/[&<>"]/g, "")}</strong><p>Selected location</p><small>Temporary map selection only.</small></div>`,
    ).addTo(map.current!);
  }

  const count = data.reduce((sum, item) => sum + item.event_count, 0);
  const sourceNote = "Surface imagery: NASA Blue Marble and NASA GIBS Blue Marble Next Generation. Imagery provided by NASA/GSFC Earth Science Data and Information System (ESDIS) Global Imagery Browse Services, with funding from NASA/HQ. It is a reference image, not live population data or ZAKYRON archive data.";

  return (
    <section className="w-full">
      <p className="sr-only" role="status">{mode === "map" ? "Interactive Earth ready. Drag to rotate, scroll to zoom, or select a location." : mode === "fallback" ? "Interactive map unavailable. Showing the Earth image fallback." : "Loading the interactive Earth."}</p>
      <div className={compact ? "mx-auto w-full max-w-[37rem]" : "grid w-full gap-5 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start"}>
        <div>
          <div className={compact ? "relative mx-auto aspect-square w-full" : "relative aspect-square w-full overflow-hidden rounded-sm border border-[#D5B77A]/20 bg-[#101F32] md:aspect-[16/10]"}>
            <div className={`${compact ? "zakyron-globe relative h-full w-full" : "zakyron-globe absolute inset-y-0 left-1/2 aspect-square h-full w-auto -translate-x-1/2"}${mode === "map" ? " zakyron-globe-live" : ""}`}>
              {mode !== "map" ? (
                // The poster is a captured MapLibre globe, not the stretched flat Earth image.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src="/earth/zakyron-globe.jpg"
                  alt=""
                  width={1088}
                  height={1088}
                  decoding="sync"
                  fetchPriority="high"
                  className="pointer-events-none absolute inset-0 z-[2] h-full w-full object-cover"
                />
              ) : null}
              <div
                ref={container}
                className={`absolute inset-0 z-[1] ${mode === "map" ? "opacity-100" : "pointer-events-none opacity-100"}`}
                aria-hidden={mode !== "map"}
                aria-label="Interactive Earth. Drag to rotate. Click to select a location. Birth and verified death lights, when available, are privacy-protected aggregates. Nearby cells gather until the view moves closer."
              />
            </div>
          </div>
          {!compact && mode === "map" ? (
            <p className="mt-2 text-center text-[11px] text-[#F5F1E8]/80">
              Drag to explore <span className="px-1 text-[#D5B77A]">·</span> Scroll to zoom <span className="px-1 text-[#D5B77A]">·</span> Select a country
            </p>
          ) : null}
        </div>

        {!compact ? (
          <aside className="space-y-5 border border-line bg-white/70 p-4 sm:p-5">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-gold-deep">Explore the Atlas</p>
              <h3 className="mt-1 text-xl text-navy">Choose a region</h3>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {CONTINENTS.map((continent) => (
                  <button key={continent.name} type="button" onClick={() => goToContinent(continent.name)} aria-pressed={selectedContinent === continent.name}
                    className={`min-h-10 border px-2 text-left text-xs transition-colors ${selectedContinent === continent.name ? "border-[#D5B77A] bg-[#D5B77A]/15 text-navy" : "border-line bg-white text-slate hover:border-[#D5B77A] hover:text-navy"}`}>
                    {continent.name}
                  </button>
                ))}
              </div>
              <button type="button" onClick={resetGlobe} className="mt-2 min-h-10 w-full border border-navy/20 px-3 text-xs text-navy hover:border-navy">Reset to whole Earth</button>
            </div>

            <div className="border-t border-line pt-4">
              <label htmlFor="atlas-place-search" className="text-sm font-medium text-navy">Find a specific place</label>
              <div className="mt-2 flex gap-2">
                <input id="atlas-place-search" value={query} onChange={(event) => { const next = event.target.value; setQuery(next); if (next.trim().length < 2) setSearchResults([]); }} onKeyDown={(event) => { if (event.key === "Enter") void searchPlaces(); }}
                  placeholder="Start typing a city, country, or region" autoComplete="off" role="combobox" aria-expanded={searchResults.length > 0} aria-controls="atlas-place-suggestions" className="min-w-0 flex-1 border border-line bg-white px-3 text-sm text-ink" />
                <button type="button" onClick={() => void searchPlaces()} disabled={searching} className="min-h-11 bg-navy px-3 text-xs text-ivory disabled:opacity-60">{searching ? "…" : "Find"}</button>
              </div>
              {searchResults.length ? (
                <ul id="atlas-place-suggestions" className="mt-2 max-h-44 space-y-1 overflow-y-auto" aria-label="Place suggestions">
                  {searchResults.map((place) => <li key={place.id}>
                    <button type="button" onClick={() => place.catalog ? selectCatalogCountry(place.catalog) : selectPlace(place)} className="w-full border border-line bg-white px-3 py-2 text-left text-xs text-ink hover:border-[#D5B77A]">{place.label}</button>
                  </li>)}
                </ul>
              ) : null}
              {searchMessage ? <p role="status" className="mt-2 text-xs leading-relaxed text-slate">{searchMessage}</p> : <p className="mt-2 text-[11px] leading-relaxed text-slate">Suggestions appear as you type. Search saved World Bank country references. Signed-in city search remains separate, and neither one is a ZAKYRON archive record.</p>}
            </div>

            <div className="border-t border-line pt-4">
              <p className="text-sm font-medium text-navy">Map layers</p>
              <div className="mt-3 space-y-2">
                <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs text-ink">
                  <input type="checkbox" checked={showBirths} onChange={(event) => setShowBirths(event.target.checked)} className="accent-[#A98545]" />
                  <span className="atlas-birth-swatch h-2.5 w-2.5 rounded-full bg-[#FFC85F] shadow-[0_0_10px_3px_rgba(255,200,95,0.8)]" /> New life / births
                </label>
                <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs text-ink">
                  <input type="checkbox" checked={showDeaths} onChange={(event) => setShowDeaths(event.target.checked)} className="accent-[#38E6B2]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#38E6B2] shadow-[0_0_10px_3px_rgba(56,230,178,0.78)]" /> Verified deaths
                </label>
              </div>
              <label htmlFor="atlas-year" className="mt-3 block text-xs text-slate">Historical reference year</label>
              <div className="mt-1 flex items-center gap-2">
                <button type="button" onClick={() => changeReferenceYear(-1)} disabled={!years.length || selectedYear === String(years[0])} aria-label="Move to previous year" className="min-h-10 min-w-10 border border-line bg-white text-navy disabled:opacity-40">←</button>
                <select id="atlas-year" value={selectedYear} onChange={(event) => setSelectedYear(event.target.value)} className="min-h-10 min-w-0 flex-1 border border-line bg-white px-3 text-xs text-ink">
                  <option value="all">All available years</option>
                  {years.map((year) => <option key={year} value={year}>{year}</option>)}
                </select>
                <button type="button" onClick={() => changeReferenceYear(1)} disabled={!years.length || selectedYear === String(years[years.length - 1])} aria-label="Move to next year" className="min-h-10 min-w-10 border border-line bg-white text-navy disabled:opacity-40">→</button>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-slate">Warm gold birth lights breathe gently; emerald-teal verified-death lights pulse more slowly. Both retain a crisp center and a soft halo, and neither disappears while its aggregate remains published. Nearby cells gather into readable clusters; mixed clusters show gold and teal cores side by side. Light size follows the grouped count within a fixed range. Lights represent protected geographic cells, never individual people.</p>
            </div>

            <div className="border-t border-line pt-4">
              <p className="text-sm font-medium text-navy">Selected area</p>
              {selectedPoint ? (
                <div className="mt-2 space-y-1 text-xs text-slate">
                  <p className="font-medium text-navy">{selectedLabel || "Map location"}</p>
                  {selectedCountry?.CONTINENT ? <p>{selectedCountry.CONTINENT}{selectedCountry.ISO_A3 ? ` · ${selectedCountry.ISO_A3}` : ""}</p> : null}
                  <p>{selectedPoint[1].toFixed(4)}° latitude, {selectedPoint[0].toFixed(4)}° longitude</p>
                  {selectedCountry && selectedCountrySummary ? (
                    <>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] uppercase tracking-[0.12em] text-gold-deep">Country record history</p>
                      <button type="button" onClick={() => setComparisonCountry({ name: selectedCountry.ADMIN ?? "Selected country", continent: selectedCountry.CONTINENT ?? "", period: selectedYear === "all" ? "All available years" : selectedYear, ...selectedCountrySummary })} className="min-h-8 border border-[#D5B77A]/60 px-2 text-[10px] text-navy hover:bg-[#D5B77A]/10">Set comparison baseline</button>
                    </div>
                    {countryHistory.length ? (
                      <div className="mt-2 space-y-2" aria-label="Historical aggregate trend">
                        {countryHistory.map((row) => {
                          const max = Math.max(1, ...countryHistory.map((item) => Math.max(item.births, item.deaths)));
                          return <div key={row.year} className="grid grid-cols-[2.5rem_1fr] items-center gap-2">
                            <span className="font-data text-[10px] text-slate">{row.year}</span>
                            <div className="space-y-1">
                              <div className="h-1.5 overflow-hidden rounded-full bg-[#FFC85F]/15"><div className="h-full rounded-full bg-[#FFC85F]" style={{ width: `${(row.births / max) * 100}%` }} /></div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-[#38E6B2]/15"><div className="h-full rounded-full bg-[#38E6B2]" style={{ width: `${(row.deaths / max) * 100}%` }} /></div>
                            </div>
                          </div>;
                        })}
                        <p className="text-[9px] text-slate">Gold: births · Teal: verified deaths. Bar lengths share one scale.</p>
                      </div>
                    ) : <p className="mt-2 text-xs text-slate">No historical aggregate series is available for this country.</p>}
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="border border-[#FFC85F]/40 bg-[#FFC85F]/10 p-2">
                        <p className="text-[10px] uppercase tracking-wide text-slate">Birth aggregates</p>
                        <p className="mt-1 text-lg font-medium text-navy">{selectedCountrySummary.births.toLocaleString()}</p>
                      </div>
                      <div className="border border-[#38E6B2]/40 bg-[#38E6B2]/10 p-2">
                        <p className="text-[10px] uppercase tracking-wide text-slate">Verified deaths</p>
                        <p className="mt-1 text-lg font-medium text-navy">{selectedCountrySummary.deaths.toLocaleString()}</p>
                      </div>
                      <p className="col-span-2 text-[10px] text-slate">{selectedCountrySummary.cells} privacy-protected cells · {selectedYear === "all" ? "All available years" : selectedYear}</p>
                    </div>
                    {comparisonCountry ? (
                      <div className="col-span-2 mt-3 border-t border-line pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[10px] uppercase tracking-[0.12em] text-gold-deep">Country comparison baseline</p>
                          <button type="button" onClick={() => setComparisonCountry(null)} className="text-[10px] text-slate underline">Clear</button>
                        </div>
                        <p className="mt-1 text-sm font-medium text-navy">{comparisonCountry.name}</p>
                        <p className="text-[10px] text-slate">{comparisonCountry.continent} · {comparisonCountry.period} · {comparisonCountry.cells} protected cells</p>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <div className="border border-[#FFC85F]/30 p-2">
                            <p className="text-[9px] uppercase tracking-wide text-slate">Birth aggregates</p>
                            <p className="mt-1 font-data text-sm text-navy">{comparisonCountry.births.toLocaleString()}</p>
                            <p className="mt-1 text-[9px] text-slate">Baseline · {comparisonCountry.name}</p>
                            <p className="mt-2 font-data text-xs text-navy">{selectedCountrySummary.births.toLocaleString()}</p>
                            <p className="text-[9px] text-slate">Selected · {selectedCountry.ADMIN}</p>
                            <p className="mt-2 border-t border-line pt-2 text-[10px] text-navy">{selectedCountrySummary.births - comparisonCountry.births > 0 ? "+" : ""}{(selectedCountrySummary.births - comparisonCountry.births).toLocaleString()} difference</p>
                          </div>
                          <div className="border border-[#38E6B2]/30 p-2">
                            <p className="text-[9px] uppercase tracking-wide text-slate">Verified deaths</p>
                            <p className="mt-1 font-data text-sm text-navy">{comparisonCountry.deaths.toLocaleString()}</p>
                            <p className="mt-1 text-[9px] text-slate">Baseline · {comparisonCountry.name}</p>
                            <p className="mt-2 font-data text-xs text-navy">{selectedCountrySummary.deaths.toLocaleString()}</p>
                            <p className="text-[9px] text-slate">Selected · {selectedCountry.ADMIN}</p>
                            <p className="mt-2 border-t border-line pt-2 text-[10px] text-navy">{selectedCountrySummary.deaths - comparisonCountry.deaths > 0 ? "+" : ""}{(selectedCountrySummary.deaths - comparisonCountry.deaths).toLocaleString()} difference</p>
                          </div>
                        </div>
                        <p className="mt-2 text-[9px] leading-relaxed text-slate">Absolute differences in published archive-event totals only. These figures are not adjusted for population, reporting coverage, or completeness and must not be interpreted as comparative birth or mortality rates.</p>
                      </div>
                    ) : null}
                    </>
                  ) : selectedCountry ? (
                    <p className="mt-2 leading-relaxed">No published ZAKYRON aggregate cells are available for this country and period. This does not mean no births or deaths occurred here.</p>
                  ) : null}
                  {selectedCountry && selectedCountrySummary && countryProfile ? (
                    <div className="mt-3 border-t border-line pt-3">
                      <p className="text-[10px] uppercase tracking-[0.12em] text-gold-deep">Archive coverage and provenance</p>
                      <p className="mt-2 text-xs text-navy">{countryProfile.representedYears[0]}–{countryProfile.representedYears[countryProfile.representedYears.length - 1]} represented in published aggregates</p>
                      <p className="mt-1 text-[10px] leading-relaxed text-slate">This is the span of years represented in the currently published cells, not a claim of continuous or complete national coverage.</p>
                      {countryProfile.sourceLabels.length ? (
                        <div className="mt-2">
                          <p className="text-[10px] font-medium text-navy">Source categories in published cells</p>
                          <ul className="mt-1 list-disc space-y-1 pl-4 text-[10px] leading-relaxed text-slate">
                            {countryProfile.sourceLabels.slice(0, 5).map((label) => <li key={label}>{label}</li>)}
                          </ul>
                        </div>
                      ) : null}
                      {countryProfile.methodologies.length ? (
                        <div className="mt-2">
                          <p className="text-[10px] font-medium text-navy">Aggregation methodology</p>
                          <ul className="mt-1 list-disc space-y-1 pl-4 text-[10px] leading-relaxed text-slate">
                            {countryProfile.methodologies.slice(0, 3).map((method) => <li key={method}>{method}</li>)}
                          </ul>
                        </div>
                      ) : null}
                      <p className="mt-2 text-[10px] leading-relaxed text-slate">These details describe published aggregate metadata only. They do not establish independent source authenticity or completeness.</p>
                    </div>
                  ) : null}
                  {selectedCountry?.ISO_A3 && /^[A-Z]{3}$/.test(selectedCountry.ISO_A3) && selectedCountry.ISO_A3 !== "-99" ? (
                    <div className="mt-4 border-t border-line pt-3">
                      <p className="text-[10px] uppercase tracking-[0.12em] text-teal-700">External demographic reference</p>
                      <p className="mt-1 text-[10px] leading-relaxed text-slate">World Bank · World Development Indicators · 1990–2025. This independent dataset is not derived from ZAKYRON archive records.</p>
                      {demographicsState?.country === selectedCountry.ISO_A3 && demographicsState.status === "ready" && demographicsState.payload?.series.some((item) => item.observations.length) ? (
                        <p className="mt-1 text-[9px] text-slate">Stored in ZAKYRON&apos;s external-data cache. A later visit refreshes a country that is more than 24 hours old.</p>
                      ) : null}
                      {demographicsState?.country === selectedCountry.ISO_A3 && demographicsState.status === "ready" && demographicsState.payload?.note ? (
                        <p className="mt-2 text-xs text-slate">{demographicsState.payload.note}</p>
                      ) : null}
                      {demographicsState?.country !== selectedCountry.ISO_A3 ? <p className="mt-2 text-xs text-slate">Loading country reference series…</p> : null}
                      {demographicsState?.country === selectedCountry.ISO_A3 && demographicsState.status === "unavailable" ? <p className="mt-2 text-xs text-slate">External demographic data is temporarily unavailable. ZAKYRON archive data remains separate.</p> : null}
                      {demographicsState?.country === selectedCountry.ISO_A3 && demographicsState.status === "ready" && demographicsState.payload ? (
                        <>
                          {demographicsState.payload.series.some((item) => item.observations.length) ? <div className="mt-3 space-y-3">
                            {demographicsState.payload.series.map((item) => {
                              const latest = item.observations[item.observations.length - 1];
                              const previous = item.observations[item.observations.length - 2];
                              const maximum = Math.max(1, ...item.observations.map((point) => point.value));
                              return (
                                <div key={item.code} className="border border-line bg-white/70 p-2">
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <p className="text-[10px] font-medium text-navy">{item.label}</p>
                                      <p className="text-[9px] text-slate">{item.code} · {item.unit} · {item.source}{item.lastUpdated ? ` · source updated ${item.lastUpdated}` : ""}</p>
                                    </div>
                                    {latest ? <div className="text-right"><p className="font-data text-sm text-navy">{latest.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p><p className="text-[9px] text-slate">{latest.year}</p></div> : <p className="text-[10px] text-slate">No observations</p>}
                                  </div>
                                  {item.observations.length ? (
                                    <div className="mt-2 flex h-8 items-end gap-px" role="img" aria-label={`${item.label} annual observations from ${item.observations[0].year} to ${latest?.year}`}>
                                      {item.observations.map((point) => <span key={point.year} title={`${point.year}: ${point.value.toLocaleString()}`} className="min-w-0 flex-1 bg-[#4B9B91]/65" style={{ height: `${Math.max(4, (point.value / maximum) * 100)}%` }} />)}
                                    </div>
                                  ) : null}
                                  {previous && latest ? <p className="mt-1 text-[9px] text-slate">Previous observation: {previous.year} · {previous.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p> : null}
                                </div>
                              );
                            })}
                          </div> : null}
                          {demographicsState.payload.series.some((item) => item.observations.length) ? <div className="mt-3 border-t border-line pt-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-navy">Country comparison</p>
                              <button type="button" onClick={() => setDemographicBaseline({ country: selectedCountry.ISO_A3!, name: selectedCountry.ADMIN ?? selectedCountry.ISO_A3!, series: demographicsState.payload!.series })} className="text-[10px] text-navy underline decoration-[#D5B77A] underline-offset-2">
                                Use {selectedCountry.ADMIN ?? "this country"} as baseline
                              </button>
                            </div>
                            {demographicBaseline ? (
                              <div className="mt-2 space-y-2">
                                <p className="text-[9px] text-slate">Baseline: {demographicBaseline.name}. Comparisons use the latest year available in both country series, not each country&apos;s separate latest year.</p>
                                {demographicsState.payload.series.map((current) => {
                                  const baseline = demographicBaseline.series.find((item) => item.code === current.code);
                                  if (!baseline) return null;
                                  const shared = latestSharedObservation(current.observations, baseline.observations);
                                  if (!shared) {
                                    return <p key={current.code} className="text-[9px] text-slate">{current.label}: no overlapping observations.</p>;
                                  }
                                  const difference = shared.current - shared.baseline;
                                  return (
                                    <div key={current.code} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 border border-line p-2">
                                      <span className="text-[9px] text-slate">{current.label} · {shared.year}</span>
                                      <span className="font-data text-[10px] text-navy">{shared.baseline.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                                      <span className="text-[9px] text-slate">→</span>
                                      <span className="font-data text-[10px] text-navy">{shared.current.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                                      <span className="col-span-4 text-[9px] text-slate">{demographicBaseline.name} to {selectedCountry.ADMIN ?? selectedCountry.ISO_A3}: {difference > 0 ? "+" : ""}{difference.toLocaleString(undefined, { maximumFractionDigits: 2 })} {current.unit}</span>
                                    </div>
                                  );
                                })}
                                <button type="button" onClick={() => setDemographicBaseline(null)} className="text-[9px] text-slate underline">Clear demographic baseline</button>
                              </div>
                            ) : <p className="mt-1 text-[9px] text-slate">Set a baseline country, then select another country to compare shared years.</p>}
                          </div> : null}
                          <p className="mt-2 text-[9px] leading-relaxed text-slate">Crude birth and death rates are expressed per 1,000 people and are not adjusted for age structure. Missing years are not interpolated. Latest year may differ by indicator.</p>
                          <p className="mt-1 text-[9px] leading-relaxed text-slate">Source: World Bank, World Development Indicators. Indicator metadata identifies underlying inputs including UN Population Division estimates and national statistical sources. Reuse subject to dataset-specific terms; World Bank series metadata identifies CC BY 4.0 for the crude birth-rate series.</p>
                          <a href="https://datahelpdesk.worldbank.org/knowledgebase/articles/889392" target="_blank" rel="noreferrer" className="mt-2 inline-block text-[10px] text-navy underline decoration-[#D5B77A] underline-offset-2">World Bank API documentation</a>
                        </>
                      ) : null}
                    </div>
                  ) : null}
                  <p className="mt-2 leading-relaxed">This is a temporary exploration selection. It is not saved to a personal archive record.</p>
                </div>
              ) : <p className="mt-2 text-xs leading-relaxed text-slate">Choose a continent, click a country, search for a place, or click the ocean to select a coordinate.</p>}
            </div>
          </aside>
        ) : null}
      </div>

      {!compact ? (
        <>
          {mode === "fallback" ? <p className="mt-4 border border-[#D5B77A]/30 bg-[#101F32] px-4 py-3 text-center text-xs text-[#F5F1E8]/80">The interactive map could not be loaded. The Earth image remains visible; interactive exploration is temporarily unavailable.</p> : null}
          {mode === "map" && status === "ready" && data.length === 0 ? <p className="mt-4 border-l-2 border-[#D5B77A] px-4 py-2 text-xs leading-relaxed text-slate">The globe is interactive. No verified, privacy-safe ZAKYRON event aggregates have been published yet. The map will show approved aggregate markers when eligible data exists.</p> : null}
          {mode === "map" && status === "unavailable" ? <p className="mt-4 text-xs text-slate">The Atlas data connection is unavailable. Geographic exploration remains available.</p> : null}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate">
            <p>{status === "loading" ? "Loading Atlas data…" : status === "unavailable" ? "Data connection unavailable" : data.length ? `${data.length} protected cells · ${count.toLocaleString()} approved events` : "No approved aggregate data published"}{lastUpdated ? ` · Updated ${new Date(lastUpdated).toLocaleString()}` : ""}</p>
            <button type="button" className="underline decoration-[#D5B77A] underline-offset-4 hover:text-navy" aria-expanded={sourcesOpen} onClick={() => setSourcesOpen((open) => !open)}>Data sources and methodology</button>
          </div>
          {sourcesOpen ? <div className="mt-3 border border-line bg-white/70 p-4 text-xs leading-relaxed text-slate">
            <p>{sourceNote}</p>
            <p className="mt-2">Public event markers use one-degree geographic cells and are published only when the database privacy threshold is met. Individual names, exact locations, record identifiers, and event dates are not exposed.</p>
            <p className="mt-2">Country outlines and region names: Natural Earth, 1:110m Admin-0 Countries (public domain; boundaries reflect the dataset’s de facto boundary conventions). Earth imagery: NASA Blue Marble and NASA GIBS Global Imagery Browse Services (NASA/GSFC ESDIS). Public source terms remain applicable.</p>
            {data.length ? <p className="mt-2">Reference years: {years.join(", ")}</p> : <p className="mt-2">No ZAKYRON event aggregates are currently published.</p>}
          </div> : null}
        </>
      ) : (
        <>
          <p className="earth-caption -mt-24 relative z-10 text-center text-[9px] tracking-[0.22em] text-[#d5c59e]/80">ONE HUMAN STORY <span className="px-1.5 text-teal-soft/90">·</span> MANY GENERATIONS</p>
        </>
      )}
    </section>
  );
}
