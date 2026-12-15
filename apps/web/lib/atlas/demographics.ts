export type DemographicObservation = { year: number; value: number };

/** Latest year present in both series. A newer year in only one series is not used. */
export function latestSharedObservation(
  current: DemographicObservation[],
  baseline: DemographicObservation[],
): { year: number; current: number; baseline: number } | null {
  const baselineByYear = new Map(baseline.map((point) => [point.year, point.value]));
  let match: DemographicObservation | null = null;
  for (const point of current) {
    if (!baselineByYear.has(point.year)) continue;
    if (!match || point.year > match.year) match = point;
  }
  if (!match) return null;
  const baselineValue = baselineByYear.get(match.year);
  if (baselineValue === undefined) return null;
  return { year: match.year, current: match.value, baseline: baselineValue };
}
