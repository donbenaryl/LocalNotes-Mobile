import type { CollectionItemDAO } from "@/http/collection-api/types";

export type CollectionSectionKey = "picks" | "lists" | "businesses";

/** Items that fit on the single row shown while a section is collapsed. */
export const COLLECTION_SECTION_ROW_SIZE: Record<CollectionSectionKey, number> = {
  picks: 2,
  lists: 1,
  businesses: 1,
};

/** Sub-collection tiles that fit on the single row shown while "Collections inside" is collapsed. */
export const CHILDREN_ROW_SIZE = 2;

type EntryOf<T extends CollectionItemDAO["item_type"]> = Extract<
  CollectionItemDAO,
  { item_type: T }
>;

export interface GroupedCollectionItems {
  picks: EntryOf<"pick">[];
  lists: EntryOf<"list">[];
  businesses: EntryOf<"business">[];
  /** Nested collections that arrive in the mixed feed. */
  collections: EntryOf<"collection">[];
}

/** Splits the mixed member feed by type, keeping feed order inside each group. */
export function groupCollectionItems(items: CollectionItemDAO[]): GroupedCollectionItems {
  const grouped: GroupedCollectionItems = {
    picks: [],
    lists: [],
    businesses: [],
    collections: [],
  };
  for (const entry of items) {
    if (entry.item_type === "pick") grouped.picks.push(entry);
    else if (entry.item_type === "list") grouped.lists.push(entry);
    else if (entry.item_type === "business") grouped.businesses.push(entry);
    else grouped.collections.push(entry);
  }
  return grouped;
}

/** How many items stay hidden behind "Show N more" while collapsed. */
export function hiddenCount(total: number, rowSize: number): number {
  return Math.max(0, total - rowSize);
}

/** Entries to render: everything when expanded, otherwise a single row. */
export function visibleEntries<T>(entries: T[], rowSize: number, expanded: boolean): T[] {
  return expanded ? entries : entries.slice(0, rowSize);
}
