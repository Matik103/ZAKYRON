export function minimumLegacyReleaseDate(from = new Date()): string {
  const next = new Date(from.getTime() + 86_400_000);
  return next.toISOString().slice(0, 10);
}
