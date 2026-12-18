/**
 * Tab badge count that agrees with the cards shown.
 *
 * The server `total` counts rows, but the client collapses duplicate ids. Once every
 * row the server reported has been fetched, the deduped length is authoritative;
 * until then (more pages remain, or the feed pool cap stopped paging) keep the total.
 */
export function resolveResultCount(
  serverTotal: number | undefined,
  uniqueCount: number,
  fetchedRowCount: number,
): number {
  if (serverTotal === undefined) return uniqueCount;
  return fetchedRowCount >= serverTotal ? uniqueCount : serverTotal;
}
