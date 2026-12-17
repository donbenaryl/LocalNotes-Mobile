import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { CollectionDAO } from "@/http/collection-api/types";
import { collectionKeys } from "@/utils/collectionQueryKeys";

export type CollectionEngagementPatch = Partial<
  Pick<CollectionDAO, "is_liked" | "likes" | "is_saved" | "saves">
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
