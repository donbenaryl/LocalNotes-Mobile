import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { CollectionDAO } from "@/http/collection-api/types";
import { collectionKeys } from "@/utils/collectionQueryKeys";

export type CollectionEngagementPatch = Partial<
  Pick<
    CollectionDAO,
    "is_liked" | "likes" | "is_saved" | "saves" | "privacy" | "shared_with" | "name" | "parent_id"
  >
>;

type Row = { id?: string; item_type?: string; item?: unknown } & Record<string, unknown>;

function isCollectionShape(value: unknown): value is CollectionDAO {
  return typeof value === "object" && value !== null && "item_count" in value;
}

/** Patch one cached row: a collection card, or a collection member entry wrapping one. */
function patchRow<T>(row: T, id: string, patch: CollectionEngagementPatch): T {
  const candidate = row as unknown as Row;
  if (candidate.item_type === "collection" && isCollectionShape(candidate.item)) {
    if (candidate.item.id !== id) return row;
    return { ...candidate, item: { ...candidate.item, ...patch } } as unknown as T;
  }
  if (isCollectionShape(row) && row.id === id) return { ...row, ...patch };
  return row;
}

/** Patches a cached value: a single collection, an array, or paged `{ pages: [{ items }] }`. */
export function applyCollectionPatch<T>(
  data: T,
  id: string,
  patch: CollectionEngagementPatch,
): T {
  if (data == null || typeof data !== "object") return data;
  if (Array.isArray(data)) {
    return data.map((row) => patchRow(row, id, patch)) as unknown as T;
  }
  const pages = (data as unknown as InfiniteData<{ items: unknown[] }>).pages;
  if (Array.isArray(pages)) {
    return {
      ...data,
      pages: pages.map((page) => ({
        ...page,
        items: page.items.map((row) => patchRow(row, id, patch)),
      })),
    };
  }
  return patchRow(data, id, patch);
}

function isCollectionRow(row: unknown, id: string): boolean {
  const candidate = row as Row | null;
  if (!candidate || typeof candidate !== "object") return false;
  if (candidate.item_type === "collection" && isCollectionShape(candidate.item)) {
    return candidate.item.id === id;
  }
  return isCollectionShape(row) && row.id === id;
}

/** Removes a collection (card or member entry) from a cached array or paged list. */
export function applyCollectionRemoval<T>(data: T, id: string): T {
  if (data == null || typeof data !== "object") return data;
  if (Array.isArray(data)) {
    return data.filter((row) => !isCollectionRow(row, id)) as unknown as T;
  }
  const pages = (data as unknown as InfiniteData<{ items: unknown[] }>).pages;
  if (Array.isArray(pages)) {
    return {
      ...data,
      pages: pages.map((page) => ({
        ...page,
        items: page.items.filter((row) => !isCollectionRow(row, id)),
      })),
    };
  }
  return data;
}

export type CollectionCacheSnapshot = [readonly unknown[], unknown][];

/** Captures every cached collection query so an optimistic change can be rolled back. */
export function snapshotCollectionCaches(queryClient: QueryClient): CollectionCacheSnapshot {
  return queryClient
    .getQueriesData({ queryKey: collectionKeys.all })
    .map(([key, data]) => [key, data]);
}

export function restoreCollectionCaches(
  queryClient: QueryClient,
  snapshot: CollectionCacheSnapshot,
) {
  for (const [key, data] of snapshot) queryClient.setQueryData(key, data);
}

/** Drops a collection from every cached list (the detail query is left alone). */
export function removeCollectionFromListCaches(queryClient: QueryClient, id: string) {
  queryClient.setQueriesData({ queryKey: collectionKeys.all }, (prev: unknown) =>
    applyCollectionRemoval(prev, id),
  );
}

/** Optimistically drop a deleted collection from every cached list and its detail query. */
export function removeCollectionFromCaches(queryClient: QueryClient, id: string) {
  queryClient.removeQueries({ queryKey: collectionKeys.detail(id) });
  removeCollectionFromListCaches(queryClient, id);
}

/** Optimistically reflect like/save changes in every cached collection query. */
export function patchCollectionCaches(
  queryClient: QueryClient,
  id: string,
  patch: CollectionEngagementPatch,
) {
  queryClient.setQueriesData({ queryKey: collectionKeys.all }, (prev: unknown) =>
    applyCollectionPatch(prev, id, patch),
  );
}

export function nextLikeState(
  isLiked: boolean,
  likes: number,
): { is_liked: boolean; likes: number } {
  return isLiked
    ? { is_liked: false, likes: Math.max(0, likes - 1) }
    : { is_liked: true, likes: likes + 1 };
}

export function nextCollectionSaveState(
  isSaved: boolean,
  saves: number,
): { is_saved: boolean; saves: number } {
  return isSaved
    ? { is_saved: false, saves: Math.max(0, saves - 1) }
    : { is_saved: true, saves: saves + 1 };
}
