/** Default stale window for main tab feeds — avoids refetch skeletons on switch. */
export const FEED_STALE_TIME_MS = 60_000;

/** Business insights are recomputed nightly, so a long stale window is safe. */
export const INSIGHTS_STALE_TIME_MS = 30 * 60_000;

/**
 * How long an unused Home feed stays in memory. Short on purpose: switching feeds (or saving a
 * pick/list, which lands on Home) otherwise keeps several feeds' data alive, and iOS kills the app
 * for memory.
 */
export const FEED_GC_TIME_MS = 30_000;
