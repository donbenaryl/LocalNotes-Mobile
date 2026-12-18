export type SearchLoadingState = "initial" | "refreshing" | "idle";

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
 * "initial": nothing to show yet, use the full-screen spinner.
 * "refreshing": results are on screen while a newer request runs, show a light inline indicator.
 * While clearing, the old results are stale, so show the full loader right away instead of
 * waiting for the new request to start.
 */
export function getSearchLoadingState({
  hasResults,
  isPending,
  isFetching,
  isClearing = false,
}: SearchLoadingInput): SearchLoadingState {
  if (isClearing) return "initial";
  if (!hasResults) return isPending ? "initial" : "idle";
  return isFetching ? "refreshing" : "idle";
}
