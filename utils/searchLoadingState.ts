export type SearchLoadingState = "initial" | "idle";

interface SearchLoadingInput {
  /** True when there is something on screen for the current query. */
  hasResults: boolean;
  /** True while the query has no data yet. */
  isPending: boolean;
  /** True while a (non-pagination) request is in flight. */
  isFetching: boolean;
  /** True from the moment the search is cleared until the new results settle. */
  isClearing?: boolean;
}

/**
 * "initial": show the skeleton loader, the only search loading indicator.
 * It covers every case where on-screen results are missing or stale: nothing loaded yet,
 * a request in flight, or the search was just cleared.
 */
export function getSearchLoadingState({
  hasResults,
  isPending,
  isFetching,
  isClearing = false,
}: SearchLoadingInput): SearchLoadingState {
  if (isClearing || isFetching) return "initial";
  if (!hasResults && isPending) return "initial";
  return "idle";
}
