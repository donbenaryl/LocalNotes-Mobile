export const MAX_VIBES_PER_SECTION = 10;

/** Top 10 per section; while searching, every match is kept so any vibe is reachable. */
export function capVibes(vibes: string[], query: string): string[] {
  return query ? vibes : vibes.slice(0, MAX_VIBES_PER_SECTION);
}

/** Number of chips on the first row, given each chip's measured y offset. */
export function countFirstRow(tops: number[]): number {
  if (tops.length === 0) return 0;
  const first = Math.min(...tops);
  return tops.filter((y) => Math.abs(y - first) <= 1).length;
}

export function hiddenCount(total: number, firstRowCount: number): number {
  return Math.max(0, total - firstRowCount);
}
