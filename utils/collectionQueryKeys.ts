import type { QueryClient } from "@tanstack/react-query";
import type { CollectionItemType } from "@/http/collection-api/types";

/**
 * Query-key conventions for Collections. Every key starts with a `collections*` root so one
 * `invalidateQueries({ queryKey: [root] })` refreshes a whole family.
 */
export const collectionKeys = {
  /** All collection queries (prefix for broad invalidation). */
  all: ["collections"] as const,
  mine: (parent: string) => ["collections", "mine", parent] as const,
  mineRoot: () => ["collections", "mine"] as const,
  detail: (id: string) => ["collections", "detail", id] as const,
  children: (id: string) => ["collections", "children", id] as const,
  items: (id: string) => ["collections", "items", id] as const,
  membership: (type: CollectionItemType, id: string, parent: string = ROOT_PARENT) =>
    ["collections", "membership", type, id, parent] as const,
  membershipRoot: () => ["collections", "membership"] as const,
  profile: (userId: string) => ["collections", "profile", userId] as const,
  discover: (query: string) => ["collections", "discover", query] as const,
  saved: () => ["collections", "saved"] as const,
  /** Search tab results; under the root so create/save/unsave refresh them too. */
  search: (...parts: (string | number | null)[]) => ["collections", "search", ...parts] as const,
} as const;

/** Parent key for the top-level (root) tab. */
export const ROOT_PARENT = "root";

/**
 * Refresh everything a save/unsave can change: counts, covers, item lists and the sheet's added
 * state. Call after a successful **unsave** of a pick, list, business or collection (the backend
 * cascades the `CollectionItem` rows), and after any collection mutation.
 */
export function invalidateCollectionCaches(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    queryKey: collectionKeys.all,
    // Also refresh queries of screens that aren't mounted, so they don't show stale rows later.
    refetchType: "all",
  });
}
