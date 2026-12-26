import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ATLAS_LIGHT_LAYERS,
  BIRTH_BLOOM_PERIOD_MS,
  BIRTH_LIGHT_LAYERS,
  CLUSTER_HIT_LAYER,
  CLUSTER_PROPERTIES,
  DEATH_LIGHT_LAYERS,
  DEATH_PULSE_PERIOD_MS,
  REALTIME_AGGREGATE_TABLE,
  aggregateFeatureCollection,
  birthBloomAmount,
  birthBloomPaint,
  clusterBirthBloomPaint,
  clusterDeathPulsePaint,
  clusterDescription,
  clusterRenderKind,
  deathPulseAmount,
  deathPulsePaint,
  isPublishableAggregate,
  lightLayerState,
  missingAtlasLayers,
  nextAggregateState,
  parseAggregatePayload,
  publishedYears,
  shouldAnimateBirthBloom,
  summarizeCluster,
  zoomScaledBlur,
  zoomScaledRadius,
} from "./aggregate-lights";

const cell = (event_type: "birth" | "death_report", event_count: number, period_year = 2024, center_lon = 10, center_lat = 50) => ({
  event_type, event_count, period_year, center_lon, center_lat,
});

describe("aggregate feature normalization", () => {
  it("keeps only publishable cells and drops malformed rows", () => {
    const collection = aggregateFeatureCollection([
      cell("birth", 12),
      cell("death_report", 9),
      { event_type: "move", event_count: 20, period_year: 2024, center_lon: 1, center_lat: 1 },
      { event_type: "birth", event_count: Number.NaN, period_year: 2024, center_lon: 1, center_lat: 1 },
      { event_type: "birth", event_count: 20, period_year: 2024, center_lon: 400, center_lat: 1 },
    ], { year: "all", showBirths: true, showDeaths: true });
    expect(collection.features).toHaveLength(1);
    expect(collection.features[0]?.properties).toEqual({ event_type: "birth", event_count: 12, period_year: 2024 });
    expect(isPublishableAggregate(cell("death_report", 10))).toBe(true);
  });

  it("uses only the selected published year and visible event types", () => {
    const rows = [cell("birth", 11, 2020), cell("birth", 15, 2024), cell("death_report", 18, 2024, 10.2, 50.2)];
    expect(aggregateFeatureCollection(rows, { year: "2024", showBirths: true, showDeaths: false }).features.map((feature) => feature.properties.event_type)).toEqual(["birth"]);
    expect(aggregateFeatureCollection(rows, { year: "2019", showBirths: true, showDeaths: true }).features).toHaveLength(0);
    expect(aggregateFeatureCollection([], { year: "all", showBirths: true, showDeaths: true }).features).toHaveLength(0);
    expect(publishedYears(rows)).toEqual([2020, 2024]);
  });
});

describe("birth and death cluster totals", () => {
  it("keeps both event types in a mixed group and ignores unknown or zero rows", () => {
    const dense = [
      ...Array.from({ length: 120 }, (_, index) => cell("birth", 10 + (index % 5), 2024, 13.4 + index * 0.001, 52.5)),
      ...Array.from({ length: 80 }, (_, index) => cell("death_report", 12, 2024, 13.4 + index * 0.001, 52.52)),
      { event_type: "other", event_count: 500, period_year: 2024, center_lon: 13.4, center_lat: 52.5 },
      cell("birth", 0),
      cell("death_report", Number.NaN),
    ];
    expect(summarizeCluster(dense)).toEqual({ birth_count: 1440, death_count: 960 });
    expect(clusterRenderKind(1440, 960)).toBe("mixed");
    expect(clusterRenderKind(12, 0)).toBe("birth");
    expect(clusterRenderKind(0, 18)).toBe("death");
    expect(clusterRenderKind(0, 0)).toBe("empty");
    expect(clusterDescription(1440, 960)).toContain("approved births");
    expect(clusterDescription(1440, 960)).toContain("verified deaths");
    expect(clusterDescription(0, 0)).toContain("No individual records");
  });

  it("sums small, medium, and large fixtures without dropping either event type", () => {
    const small = [cell("birth", 11), cell("death_report", 14, 2024, 10.1, 50.1)];
    expect(summarizeCluster(small)).toEqual({ birth_count: 11, death_count: 14 });
    const medium = Array.from({ length: 240 }, (_, index) => cell(index % 3 === 0 ? "death_report" : "birth", 10, 2024, 2 + (index % 12) * 0.01, 48 + (index % 8) * 0.01));
    expect(summarizeCluster(medium)).toEqual({ birth_count: 1600, death_count: 800 });
    const rows = Array.from({ length: 5000 }, (_, index) => cell(index % 2 === 0 ? "birth" : "death_report", 10, 2023, (index % 360) - 180, (index % 170) - 85));
    const totals = summarizeCluster(rows);
    expect(totals.birth_count).toBe(25000);
    expect(totals.death_count).toBe(25000);
    expect(JSON.stringify(CLUSTER_PROPERTIES.birth_count)).toContain('"birth"');
    expect(JSON.stringify(CLUSTER_PROPERTIES.death_count)).toContain('"death_report"');
    expect(summarizeCluster(medium)).toEqual(summarizeCluster([...medium].reverse()));
  });
});

describe("layer filters", () => {
  it("applies the year and event visibility to every birth, death, and cluster layer", () => {
    const hiddenBirths = lightLayerState({ year: "2024", showBirths: false, showDeaths: true });
    for (const layer of BIRTH_LIGHT_LAYERS) expect(hiddenBirths[layer]?.visibility).toBe("none");
    for (const layer of DEATH_LIGHT_LAYERS) expect(hiddenBirths[layer]?.visibility).toBe("visible");
    expect(hiddenBirths[CLUSTER_HIT_LAYER]?.visibility).toBe("visible");
    expect(hiddenBirths["zakyron-birth-cells"]?.filter).toContainEqual(["==", ["get", "period_year"], 2024]);
    expect(hiddenBirths["zakyron-cluster-birth-core"]?.filter.flat(4).join(" ")).not.toContain("period_year");
    expect(hiddenBirths["zakyron-cluster-death-core"]?.filter).toContainEqual(["has", "point_count"]);
    const hiddenBoth = lightLayerState({ year: "all", showBirths: false, showDeaths: false });
    for (const layer of ATLAS_LIGHT_LAYERS) expect(hiddenBoth[layer]?.visibility).toBe("none");
    expect(Object.keys(lightLayerState({ year: "all", showBirths: true, showDeaths: true })).sort()).toEqual([...ATLAS_LIGHT_LAYERS].sort());
  });

  it("caps light radius, interpolates blur by zoom, and disables the birth bloom when reduced motion is requested", () => {
    const radius = zoomScaledRadius("event_count", 8, 16);
    expect(radius[2]).toEqual(["zoom"]);
    expect(JSON.stringify(radius)).toContain("1000");
    expect(JSON.stringify(radius)).toContain("16");
    expect(zoomScaledBlur(0.6, 0.8)).toEqual(["interpolate", ["linear"], ["zoom"], 1, 0.8, 5, 0.6]);
    expect(shouldAnimateBirthBloom(true)).toBe(false);
    expect(shouldAnimateBirthBloom(false)).toBe(true);
    expect(BIRTH_BLOOM_PERIOD_MS).toBe(4200);
    expect(birthBloomAmount(0)).toBeCloseTo(0.5);
    expect(birthBloomAmount(BIRTH_BLOOM_PERIOD_MS / 4)).toBeCloseTo(1);
    const still = birthBloomPaint(1, true);
    const breathing = birthBloomPaint(1, false);
    expect(JSON.stringify(still.radius)).toContain("23");
    expect(breathing.opacity).toBeLessThanOrEqual(0.68);
    expect(breathing.opacity).toBeGreaterThan(0.52);
    const clusterStill = clusterBirthBloomPaint(1, true);
    const clusterBreathing = clusterBirthBloomPaint(1, false);
    expect(JSON.stringify(clusterStill.radius)).toContain("birth_count");
    expect(JSON.stringify(clusterStill.radius)).toContain("death_count");
    expect(clusterBreathing.opacity).toBeLessThanOrEqual(0.71);
    expect(clusterBreathing.opacity).toBeGreaterThan(0.56);
    expect(DEATH_PULSE_PERIOD_MS).toBe(5600);
    expect(deathPulseAmount(0)).toBeCloseTo(0.5);
    expect(deathPulseAmount(DEATH_PULSE_PERIOD_MS / 4)).toBeCloseTo(1);
    const deathStill = deathPulsePaint(1, true);
    const deathPulse = deathPulsePaint(1, false);
    expect(JSON.stringify(deathStill.radius)).toContain("20");
    expect(deathStill.opacity).toBe(0.42);
    expect(deathPulse.opacity).toBeGreaterThan(0.32);
    expect(deathPulse.opacity).toBeLessThanOrEqual(0.52);
    const clusterDeathStill = clusterDeathPulsePaint(1, true);
    const clusterDeathPulse = clusterDeathPulsePaint(1, false);
    expect(JSON.stringify(clusterDeathStill.radius)).toContain("death_count");
    expect(clusterDeathStill.opacity).toBe(0.46);
    expect(clusterDeathPulse.opacity).toBeGreaterThan(0.34);
    expect(clusterDeathPulse.opacity).toBeLessThanOrEqual(0.54);
  });
});

describe("aggregate response state", () => {
  it("keeps the previous published cells when a refresh fails", () => {
    const previous = [cell("birth", 12)];
    expect(nextAggregateState(previous, { ok: false })).toEqual({ data: previous, status: "unavailable" });
    expect(nextAggregateState(previous, { ok: true, aggregates: [] })).toEqual({ data: [], status: "ready" });
  });

  it("rejects malformed payloads and drops unpublished rows from an otherwise valid list", () => {
    expect(parseAggregatePayload(null)).toEqual({ ok: false });
    expect(parseAggregatePayload({ aggregates: "nope" })).toEqual({ ok: false });
    expect(parseAggregatePayload({ aggregates: [cell("birth", 12), cell("death_report", 4)], lastUpdated: "2026-12-18T00:00:00Z" })).toEqual({
      ok: true,
      aggregates: [cell("birth", 12)],
      lastUpdated: "2026-12-18T00:00:00Z",
    });
    expect(parseAggregatePayload({ aggregates: [] })).toEqual({ ok: true, aggregates: [], lastUpdated: null });
  });
});

describe("map lifecycle contracts", () => {
  it("recreates missing light layers after a style reload and listens only to published aggregates", () => {
    const present = new Set(["zakyron-birth-glow", "zakyron-death-glow"]);
    expect(missingAtlasLayers((id) => present.has(id))).toEqual(ATLAS_LIGHT_LAYERS.filter((id) => !present.has(id)));
    const map = readFileSync(join(process.cwd(), "components/living-atlas-map.tsx"), "utf8");
    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    const route = readFileSync(join(process.cwd(), "app/api/atlas/aggregates/route.ts"), "utf8");
    expect(map).toContain("export function LivingAtlasMap");
    expect(map).toContain("style.load");
    expect(map).toContain('setProjection({ type: "globe" })');
    expect(map).toContain('mode === "fallback"');
    expect(map).toContain("/earth/zakyron-globe.jpg");
    expect(map).toContain('mode !== "map"');
    expect(map).toContain("zakyron-globe-live");
    expect(map).toContain("loadMaplibre");
    expect(map).not.toContain("canCreateWebGl");
    expect(map).not.toContain("WEBGL_lose_context");
    expect(map).toContain("antialias: false");
    expect(map).toContain("maplibreModule = null");
    expect(map).toContain("keepTrying");
    expect(map).not.toContain("opacity-0");
    expect(readFileSync(join(process.cwd(), "app/globals.css"), "utf8")).toContain("maplibre-gl/dist/maplibre-gl.css");
    expect(map).toContain("GLOBE_HOME_ZOOM = 1.25");
    expect(map).toContain("GLOBE_ATLAS_ZOOM = 1.45");
    expect(map).toContain("zoom: compact ? GLOBE_HOME_ZOOM : GLOBE_ATLAS_ZOOM");
    expect(map).not.toContain("earth-halo");
    expect(map).toContain("setSky(earthSky)");
    expect(map).toContain('once("render"');
    expect(map).not.toContain("NavigationControl");
    expect(map).not.toContain("EarthGlobe");
    expect(map).not.toContain("/earth/zakyron-earth.jpg");
    expect(css).toContain("clip-path: circle(50%)");
    expect(css).toContain('url("/earth/zakyron-globe.jpg")');
    expect(css).toContain(".zakyron-globe-live");
    expect(css).toContain("border-radius: 0");
    expect(css).toContain(".maplibregl-ctrl-top-right");
    expect(css).not.toContain(".maplibregl-ctrl-group");
    expect(map).toContain("cancelAnimationFrame(animationFrame)");
    expect(map).toContain("deathPulsePaint");
    expect(map).toContain("clusterDeathPulsePaint");
    expect(map).toContain("prefers-reduced-motion");
    expect(map).toContain("REALTIME_AGGREGATE_TABLE");
    expect(map).toContain("setData(visibleAggregates");
    expect(map).not.toContain("life_events");
    expect(route).toContain(`from("${REALTIME_AGGREGATE_TABLE}")`);
    expect(route).not.toContain("service_role");
  });
});
