import type { CollectionItemDAO } from "@/http/collection-api/types";
import {
  CHILDREN_ROW_SIZE,
  COLLECTION_SECTION_ROW_SIZE,
  groupCollectionItems,
  hiddenCount,
  visibleEntries,
} from "@/utils/collectionSections";

const entry = (id: string, item_type: string) =>
  ({ id, item_type, added_at: "", item: { id: `t-${id}` } }) as unknown as CollectionItemDAO;

describe("groupCollectionItems", () => {
  it("groups by type and keeps feed order", () => {
    const grouped = groupCollectionItems([
      entry("1", "pick"),
      entry("2", "list"),
      entry("3", "pick"),
      entry("4", "business"),
      entry("5", "collection"),
    ]);
    expect(grouped.picks.map((e) => e.id)).toEqual(["1", "3"]);
    expect(grouped.lists.map((e) => e.id)).toEqual(["2"]);
    expect(grouped.businesses.map((e) => e.id)).toEqual(["4"]);
    expect(grouped.collections.map((e) => e.id)).toEqual(["5"]);
  });

  it("returns empty groups for no items", () => {
    expect(groupCollectionItems([])).toEqual({
      picks: [],
      lists: [],
      businesses: [],
      collections: [],
    });
  });
});

describe("hiddenCount", () => {
  it("5 picks (2 per row) hide 3", () =>
    expect(hiddenCount(5, COLLECTION_SECTION_ROW_SIZE.picks)).toBe(3));
  it("2 lists (1 per row) hide 1", () =>
    expect(hiddenCount(2, COLLECTION_SECTION_ROW_SIZE.lists)).toBe(1));
  it("never goes negative", () => {
    expect(hiddenCount(1, 2)).toBe(0);
    expect(hiddenCount(0, 1)).toBe(0);
  });
});

describe("visibleEntries", () => {
  it("shows one row while collapsed", () =>
    expect(visibleEntries([1, 2, 3, 4, 5], 2, false)).toEqual([1, 2]));
  it("shows everything when expanded", () =>
    expect(visibleEntries([1, 2, 3, 4, 5], 2, true)).toEqual([1, 2, 3, 4, 5]));
});

describe("sub-collections row", () => {
  const children = ["a", "b", "c", "d", "e"];
  it("5 children (2 per row) hide 3", () =>
    expect(hiddenCount(children.length, CHILDREN_ROW_SIZE)).toBe(3));
  it("collapsed shows one row, expanded shows all", () => {
    expect(visibleEntries(children, CHILDREN_ROW_SIZE, false)).toEqual(["a", "b"]);
    expect(visibleEntries(children, CHILDREN_ROW_SIZE, true)).toEqual(children);
  });
});
