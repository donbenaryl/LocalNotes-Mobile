interface EmptyFeedRetryInput {
  isLoading: boolean;
  isRefetching: boolean;
  isEmpty: boolean;
  /** Any user-chosen narrowing (filters, vibes, categories, match): empty is then legitimate. */
  hasUserFilters: boolean;
  /** Identifies the feed being shown (content type + location). */
  feedKey: string;
  /** Key of the last feed we already retried, if any. */
  retriedKey: string | null;
}

/**
 * An empty default feed (no user filters) is often a transient result, e.g. right after login.
 * Retry it once per feed key; a second empty result is then trusted.
 */
export function shouldRetryEmptyFeed({
  isLoading,
  isRefetching,
  isEmpty,
  hasUserFilters,
  feedKey,
  retriedKey,
}: EmptyFeedRetryInput): boolean {
  if (isLoading || isRefetching || !isEmpty || hasUserFilters) return false;
  return retriedKey !== feedKey;
}
