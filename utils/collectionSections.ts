import type { CollectionDAO, CollectionItemDAO } from "@/http/collection-api/types";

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

/** Splits entries into rows of `size` (last row may be shorter). */
export function chunk<T>(entries: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < entries.length; i += size) rows.push(entries.slice(i, i + size));
  return rows;
}

/** How many items stay hidden behind "Show N more" while collapsed. */
export function hiddenCount(total: number, rowSize: number): number {
  return Math.max(0, total - rowSize);
}

/** Entries to render: everything when expanded, otherwise a single row. */
export function visibleEntries<T>(entries: T[], rowSize: number, expanded: boolean): T[] {
  return expanded ? entries : entries.slice(0, rowSize);
}

/** One tile in the merged "Collections" section: an own sub-collection or a member collection. */
export type CollectionTile =
  | { kind: "child"; collection: CollectionDAO }
  | { kind: "entry"; entry: EntryOf<"collection"> };

/** Own sub-collections first, then member collections; a collection in both lists shows once. */
export function mergeCollectionTiles(
  children: CollectionDAO[],
  entries: EntryOf<"collection">[],
): CollectionTile[] {
  const childIds = new Set(children.map((child) => child.id));
  return [
    ...children.map((collection): CollectionTile => ({ kind: "child", collection })),
    ...entries
      .filter((entry) => !childIds.has(entry.item.id))
      .map((entry): CollectionTile => ({ kind: "entry", entry })),
  ];
}

/** One rendered section of the collection detail body. */
export type CollectionSectionRow =
  | { key: CollectionSectionKey; entries: CollectionItemDAO[] }
  | { key: "collections"; tiles: CollectionTile[] };

/**
 * Section rows for the detail body. The "collections" row waits for the children query so
 * tiles are laid out once in final order (late children would re-column and remount images).
 */
export function buildSectionRows(
  items: CollectionItemDAO[],
  children: CollectionDAO[],
  childrenReady: boolean,
): CollectionSectionRow[] {
  const grouped = groupCollectionItems(items);
  const rows: CollectionSectionRow[] = [];
  if (grouped.picks.length > 0) rows.push({ key: "picks", entries: grouped.picks });
  if (grouped.lists.length > 0) rows.push({ key: "lists", entries: grouped.lists });
  if (grouped.businesses.length > 0) rows.push({ key: "businesses", entries: grouped.businesses });
  if (childrenReady) {
    const tiles = mergeCollectionTiles(children, grouped.collections);
    if (tiles.length > 0) rows.push({ key: "collections", tiles });
  }
  return rows;
}
