/**
 * Space to reserve at the top of the Search stage so a full-height panel
 * starts below the floating filter header. `filterHeaderBottom` is in window
 * coordinates and `hostTop` is the stage's window-space top.
 */
export function getFilterHeaderInset(
  filterHeaderBottom: number | null,
  hostTop: number | null,
  clearance: number,
): number {
  if (filterHeaderBottom === null || hostTop === null) return 0;
  return Math.max(filterHeaderBottom - hostTop, 0) + clearance;
}
