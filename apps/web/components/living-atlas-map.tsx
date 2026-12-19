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
  clusterDescription,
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