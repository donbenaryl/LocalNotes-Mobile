import type { CollectionItemDAO, CollectionItemType } from "@/http/collection-api/types";

const keyOf = (type: CollectionItemType, id: string) => `${type}:${id}`;

/** Keys (`type:id`) of everything a collection already holds. */
export function buildAddedKeys(items: readonly CollectionItemDAO[]): Set<string> {
  return new Set(items.map((entry) => keyOf(entry.item_type, entry.item.id)));
}

/**
 * Saved items of one type that can still be added: drops those already in the collection and,
 * for collections, the open collection itself (`excludeId`).
 */
export function filterNotInCollection<T extends { id: string }>(
  saved: readonly T[],
  type: CollectionItemType,
  addedKeys: ReadonlySet<string>,
  excludeId?: string,
): T[] {
  return saved.filter((item) => item.id !== excludeId && !addedKeys.has(keyOf(type, item.id)));
}

/**
 * Only items the viewer actually saved can be filed (the backend rejects the rest). The saved
 * endpoint also returns liked-only collections, which have `is_saved: false`.
 */
export function onlySaved<T extends { is_saved: boolean }>(items: readonly T[]): T[] {
  return items.filter((item) => item.is_saved);
}
