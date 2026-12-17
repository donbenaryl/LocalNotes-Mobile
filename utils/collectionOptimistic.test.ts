import { QueryClient } from "@tanstack/react-query";
import {
  removeCollectionFromListCaches,
  restoreCollectionCaches,
  snapshotCollectionCaches,
} from "./collectionCachePatch";
import {
  applyOptimisticMove,
  applyOptimisticUpdate,
  optimisticUpdatePatch,
} from "./collectionOptimistic";
import { collectionKeys } from "./collectionQueryKeys";

const card = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: id,
  item_count: 1,
  privacy: "Public",
  shared_with: [],
  parent_id: null,
  ...extra,
});

const seed = () => {
  const qc = new QueryClient();
  qc.setQueryData(collectionKeys.mine("root"), {
    pages: [{ items: [card("a"), card("b")], next: null }],
    pageParams: [1],
  });
  qc.setQueryData(collectionKeys.detail("a"), card("a"));
  return qc;
};

describe("optimisticUpdatePatch", () => {
  it("maps name and privacy, clearing people unless Specific People", () => {
    expect(optimisticUpdatePatch({ name: "N" })).toEqual({ name: "N" });
    expect(optimisticUpdatePatch({ privacy: "Private" })).toEqual({
      privacy: "Private",
      shared_with: [],
    });
    expect(optimisticUpdatePatch({ privacy: "Specific People", shared_with: ["u"] })).toEqual({
      privacy: "Specific People",
      shared_with: ["u"],
    });
  });
});

describe("optimistic cache changes", () => {
  it("updates list and detail caches", () => {
    const qc = seed();
    applyOptimisticUpdate(qc, "a", { name: "New", privacy: "Private" });
    const list = qc.getQueryData<{ pages: { items: { name: string; privacy: string }[] }[] }>(
      collectionKeys.mine("root"),
    );
    expect(list?.pages[0].items[0]).toMatchObject({ name: "New", privacy: "Private" });
    expect(qc.getQueryData(collectionKeys.detail("a"))).toMatchObject({ name: "New" });
  });

  it("move drops the card from lists and re-parents the detail", () => {
    const qc = seed();
    applyOptimisticMove(qc, "a", "p");
    const list = qc.getQueryData<{ pages: { items: { id: string }[] }[] }>(
      collectionKeys.mine("root"),
    );
    expect(list?.pages[0].items.map((c) => c.id)).toEqual(["b"]);
    expect(qc.getQueryData(collectionKeys.detail("a"))).toMatchObject({ parent_id: "p" });
  });

  it("list-only removal keeps the detail query", () => {
    const qc = seed();
    removeCollectionFromListCaches(qc, "a");
    expect(qc.getQueryData(collectionKeys.detail("a"))).toBeDefined();
  });

  it("restores a snapshot after a failed change", () => {
    const qc = seed();
    const before = qc.getQueryData(collectionKeys.mine("root"));
    const snapshot = snapshotCollectionCaches(qc);
    applyOptimisticMove(qc, "a", null);
    restoreCollectionCaches(qc, snapshot);
    expect(qc.getQueryData(collectionKeys.mine("root"))).toEqual(before);
    expect(qc.getQueryData(collectionKeys.detail("a"))).toMatchObject({ parent_id: null });
  });
});
