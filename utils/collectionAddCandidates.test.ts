import { buildAddedKeys, filterNotInCollection, onlySaved } from "./collectionAddCandidates";
import type { CollectionItemDAO } from "@/http/collection-api/types";

const entry = (item_type: string, id: string) =>
  ({ id: `row-${item_type}-${id}`, added_at: "", item_type, item: { id } }) as unknown as CollectionItemDAO;

describe("collectionAddCandidates", () => {
  const added = buildAddedKeys([entry("pick", "1"), entry("list", "2"), entry("collection", "9")]);

  it("drops items already in the collection, per type", () => {
    const saved = [{ id: "1" }, { id: "2" }, { id: "3" }];
    expect(filterNotInCollection(saved, "pick", added)).toEqual([{ id: "2" }, { id: "3" }]);
    expect(filterNotInCollection(saved, "list", added)).toEqual([{ id: "1" }, { id: "3" }]);
    expect(filterNotInCollection(saved, "business", added)).toEqual(saved);
  });

  it("excludes the open collection itself and members", () => {
    const saved = [{ id: "5" }, { id: "9" }, { id: "7" }];
    expect(filterNotInCollection(saved, "collection", added, "5")).toEqual([{ id: "7" }]);
  });

  it("handles an empty collection", () => {
    expect(filterNotInCollection([{ id: "1" }], "pick", buildAddedKeys([]))).toEqual([{ id: "1" }]);
  });

  it("onlySaved drops liked-only or unsaved collections", () => {
    const items = [
      { id: "a", is_saved: true },
      { id: "b", is_saved: false },
    ];
    expect(onlySaved(items)).toEqual([{ id: "a", is_saved: true }]);
    expect(filterNotInCollection(onlySaved(items), "collection", buildAddedKeys([]))).toEqual([
      { id: "a", is_saved: true },
    ]);
  });
});
