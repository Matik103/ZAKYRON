export type AggregateEventType = "birth" | "death_report";

export type AggregateRecord = {
  event_type: string;
  period_year: number;
  event_count: number;
  center_lat: number;
  center_lon: number;
};

export type AggregateFeatureCollection = {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: { type: "Point"; coordinates: [number, number] };
    properties: { event_type: AggregateEventType; event_count: number; period_year: number };
  }>;
};

export type AggregateView = {
  year: string;
  showBirths: boolean;
  showDeaths: boolean;
};

export type ClusterRenderKind = "birth" | "death" | "mixed" | "empty";

// MapLibre rounds clusterMaxZoom to an integer. The globe zoom range is 1–5,
// so clusters cover the world and continent views and release into cells by zoom 4.
export const CLUSTER_MAX_ZOOM = 3;
export const CLUSTER_RADIUS = 46;
export const CLUSTER_MIN_POINTS = 2;
export const COUNTRY_CELL_ZOOM = 4.1;
export const BIRTH_BLOOM_PERIOD_MS = 4200;
export const DEATH_PULSE_PERIOD_MS = 5600;
export const BIRTH_COLOR = "#FFC85F";
export const DEATH_COLOR = "#38E6B2";
export const ATLAS_AGGREGATE_SOURCE = "zakyron-atlas-aggregates";
export const REALTIME_AGGREGATE_TABLE = "public_atlas_aggregates";
export const BIRTH_LIGHT_LAYERS = [
  "zakyron-birth-glow",
  "zakyron-birth-cells",
  "zakyron-cluster-birth-glow",
  "zakyron-cluster-birth-core",
] as const;
export const DEATH_LIGHT_LAYERS = [
  "zakyron-death-glow",
  "zakyron-death-cells",
  "zakyron-cluster-death-glow",
  "zakyron-cluster-death-core",
] as const;
export const CLUSTER_HIT_LAYER = "zakyron-cluster-hit";
export const CLUSTER_INTERACTION_LAYERS = [
  CLUSTER_HIT_LAYER,
  "zakyron-cluster-birth-glow",
  "zakyron-cluster-birth-core",
  "zakyron-cluster-death-glow",
  "zakyron-cluster-death-core",
] as const;
export const ATLAS_LIGHT_LAYERS = [
  ...BIRTH_LIGHT_LAYERS,
  ...DEATH_LIGHT_LAYERS,
  CLUSTER_HIT_LAYER,
] as const;

const BIRTH_COUNT = ["+", ["case", ["==", ["get", "event_type"], "birth"], ["coalesce", ["get", "event_count"], 0], 0]];
const DEATH_COUNT = ["+", ["case", ["==", ["get", "event_type"], "death_report"], ["coalesce", ["get", "event_count"], 0], 0]];

export const CLUSTER_PROPERTIES = {
  birth_count: BIRTH_COUNT,
  death_count: DEATH_COUNT,
};

export function isPublishableAggregate(item: AggregateRecord): item is AggregateRecord & { event_type: AggregateEventType } {
  return (item.event_type === "birth" || item.event_type === "death_report")
    && Number.isInteger(item.period_year)
    && item.period_year >= 1800
    && item.period_year <= 2200
    && Number.isFinite(item.event_count)
    && item.event_count >= 10
    && Number.isFinite(item.center_lat)
    && item.center_lat >= -90
    && item.center_lat <= 90
    && Number.isFinite(item.center_lon)
    && item.center_lon >= -180
    && item.center_lon <= 180;
}

export function publishedAggregates<T extends AggregateRecord>(rows: T[]): Array<T & { event_type: AggregateEventType }> {
  return rows.filter((item): item is T & { event_type: AggregateEventType } => isPublishableAggregate(item));
}

export function publishedYears(rows: AggregateRecord[]) {
  return [...new Set(publishedAggregates(rows).map((item) => item.period_year))].sort((a, b) => a - b);
}

export function parseAggregatePayload<T extends AggregateRecord>(payload: unknown): { ok: true; aggregates: Array<T & { event_type: AggregateEventType }>; lastUpdated: string | null } | { ok: false } {
  if (!payload || typeof payload !== "object") return { ok: false };
  const record = payload as { aggregates?: unknown; lastUpdated?: unknown };
  if (!Array.isArray(record.aggregates)) return { ok: false };
  const aggregates = record.aggregates.filter((item): item is T & { event_type: AggregateEventType } => {
    if (!item || typeof item !== "object") return false;
    return isPublishableAggregate(item as AggregateRecord);
  });
  return {
    ok: true,
    aggregates,
    lastUpdated: typeof record.lastUpdated === "string" ? record.lastUpdated : null,
  };
}

export function aggregateFeatureCollection(data: AggregateRecord[], view: AggregateView): AggregateFeatureCollection {
  const year = view.year === "all" ? null : Number(view.year);
  return {
    type: "FeatureCollection",
    features: publishedAggregates(data).filter((item) => {
      if (year !== null && item.period_year !== year) return false;
      if (item.event_type === "birth" && !view.showBirths) return false;
      if (item.event_type === "death_report" && !view.showDeaths) return false;
      return true;
    }).map((item) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [item.center_lon, item.center_lat] as [number, number] },
      properties: {
        event_type: item.event_type,
        event_count: item.event_count,
        period_year: item.period_year,
      },
    })),
  };
}

function safeCount(value: number) {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function summarizeCluster(features: Array<Pick<AggregateRecord, "event_type" | "event_count">>) {
  return features.reduce((totals, feature) => {
    const count = safeCount(feature.event_count);
    if (feature.event_type === "birth") totals.birth_count += count;
    if (feature.event_type === "death_report") totals.death_count += count;
    return totals;
  }, { birth_count: 0, death_count: 0 });
}

export function clusterRenderKind(birthCount: number, deathCount: number): ClusterRenderKind {
  const births = safeCount(birthCount);
  const deaths = safeCount(deathCount);
  if (births && deaths) return "mixed";
  if (births) return "birth";
  if (deaths) return "death";
  return "empty";
}

export function clusterDescription(birthCount: number, deathCount: number) {
  const births = Math.round(safeCount(birthCount));
  const deaths = Math.round(safeCount(deathCount));
  if (births && deaths) return `${births.toLocaleString()} approved births and ${deaths.toLocaleString()} verified deaths in nearby protected cells.`;
  if (births) return `${births.toLocaleString()} approved births in nearby protected cells.`;
  if (deaths) return `${deaths.toLocaleString()} verified deaths in nearby protected cells.`;
  return "Protected aggregate cells. No individual records are displayed.";
}

type LayerState = { filter: unknown[]; visibility: "visible" | "none" };

export function lightLayerState(view: AggregateView): Record<string, LayerState> {
  const year = view.year === "all" ? null : ["==", ["get", "period_year"], Number(view.year)];
  const point = (eventType: AggregateEventType) => year
    ? ["all", ["!", ["has", "point_count"]], ["==", ["get", "event_type"], eventType], year]
    : ["all", ["!", ["has", "point_count"]], ["==", ["get", "event_type"], eventType]];
  const cluster = (countKey: "birth_count" | "death_count") => ["all", ["has", "point_count"], [">", ["coalesce", ["get", countKey], 0], 0]];
  const hitVisible = view.showBirths || view.showDeaths;
  const state = (filter: unknown[], visible: boolean): LayerState => ({ filter, visibility: visible ? "visible" : "none" });
  return {
    "zakyron-birth-glow": state(point("birth"), view.showBirths),
    "zakyron-birth-cells": state(point("birth"), view.showBirths),
    "zakyron-cluster-birth-glow": state(cluster("birth_count"), view.showBirths),
    "zakyron-cluster-birth-core": state(cluster("birth_count"), view.showBirths),
    "zakyron-death-glow": state(point("death_report"), view.showDeaths),
    "zakyron-death-cells": state(point("death_report"), view.showDeaths),
    "zakyron-cluster-death-glow": state(cluster("death_count"), view.showDeaths),
    "zakyron-cluster-death-core": state(cluster("death_count"), view.showDeaths),
    [CLUSTER_HIT_LAYER]: state(["all", ["has", "point_count"]], hitVisible),
  };
}

export function zoomScaledRadius(countProperty: string, minimum: number, maximum: number) {
  const mid = (minimum + maximum) / 2;
  const atZoom = (scale: number) => ["interpolate", ["linear"], ["get", countProperty], 10, minimum * scale, 100, mid * scale, 1000, maximum * scale];
  return ["interpolate", ["linear"], ["zoom"], 0.5, atZoom(0.75), 2.2, atZoom(0.9), 4.5, atZoom(1)];
}

export function mixedInnerRadius(countProperty: "birth_count" | "death_count", otherCount: "birth_count" | "death_count", minimum: number, maximum: number) {
  const mid = (minimum + maximum) / 2;
  const atZoom = (scale: number) => ["*",
    ["case", [">", ["coalesce", ["get", otherCount], 0], 0], 0.62, 1],
    ["interpolate", ["linear"], ["get", countProperty], 10, minimum * scale, 100, mid * scale, 1000, maximum * scale],
  ];
  return ["interpolate", ["linear"], ["zoom"], 0.5, atZoom(0.75), 2.2, atZoom(0.9), 4.5, atZoom(1)];
}

export function zoomScaledBlur(closeBlur: number, farBlur: number) {
  return ["interpolate", ["linear"], ["zoom"], 1, farBlur, 5, closeBlur];
}

export function shouldAnimateBirthBloom(prefersReducedMotion: boolean) {
  return !prefersReducedMotion;
}

export function birthBloomAmount(elapsedMs: number) {
  const phase = (elapsedMs / BIRTH_BLOOM_PERIOD_MS) * Math.PI * 2;
  return (Math.sin(phase) + 1) / 2;
}

export function birthBloomPaint(amount: number, prefersReducedMotion: boolean) {
  if (!shouldAnimateBirthBloom(prefersReducedMotion) || !Number.isFinite(amount)) {
    return { radius: zoomScaledRadius("event_count", 15, 23), opacity: 0.62 };
  }
  const breath = Math.min(1, Math.max(0, amount));
  return {
    radius: zoomScaledRadius("event_count", 14 + breath * 2, 21 + breath * 3),
    opacity: 0.52 + breath * 0.16,
  };
}

export function clusterBirthBloomPaint(amount: number, prefersReducedMotion: boolean) {
  if (!shouldAnimateBirthBloom(prefersReducedMotion) || !Number.isFinite(amount)) {
    return { radius: mixedInnerRadius("birth_count", "death_count", 15, 22), opacity: 0.66 };
  }
  const breath = Math.min(1, Math.max(0, amount));
  return {
    radius: mixedInnerRadius("birth_count", "death_count", 14 + breath * 1.8, 21 + breath * 2.2),
    opacity: 0.56 + breath * 0.14,
  };
}

export function deathPulseAmount(elapsedMs: number) {
  const phase = (elapsedMs / DEATH_PULSE_PERIOD_MS) * Math.PI * 2;
  return (Math.sin(phase) + 1) / 2;
}

export function deathPulsePaint(amount: number, prefersReducedMotion: boolean) {
  if (!shouldAnimateBirthBloom(prefersReducedMotion) || !Number.isFinite(amount)) {
    return { radius: zoomScaledRadius("event_count", 13, 20), opacity: 0.42 };
  }
  const pulse = Math.min(1, Math.max(0, amount));
  return {
    radius: zoomScaledRadius("event_count", 12 + pulse * 2, 19 + pulse * 3),
    opacity: 0.32 + pulse * 0.2,
  };
}

export function clusterDeathPulsePaint(amount: number, prefersReducedMotion: boolean) {
  if (!shouldAnimateBirthBloom(prefersReducedMotion) || !Number.isFinite(amount)) {
    return { radius: zoomScaledRadius("death_count", 14, 22), opacity: 0.46 };
  }
  const pulse = Math.min(1, Math.max(0, amount));
  return {
    radius: zoomScaledRadius("death_count", 13 + pulse * 2, 21 + pulse * 3),
    opacity: 0.34 + pulse * 0.2,
  };
}

export function nextAggregateState<T>(previous: T[], result: { ok: true; aggregates: T[] } | { ok: false }) {
  if (!result.ok) return { data: previous, status: "unavailable" as const };
  return { data: result.aggregates, status: "ready" as const };
}

export function missingAtlasLayers(hasLayer: (id: string) => boolean) {
  return ATLAS_LIGHT_LAYERS.filter((id) => !hasLayer(id));
}
