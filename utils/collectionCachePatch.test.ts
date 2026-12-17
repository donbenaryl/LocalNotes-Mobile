import { QueryClient } from "@tanstack/react-query";
import {
  applyCollectionPatch,
  applyCollectionRemoval,
  removeCollectionFromCaches,
  nextCollectionSaveState,
  nextLikeState,
  patchCollectionCaches,
} from "./collectionCachePatch";
import { collectionKeys } from "./collectionQueryKeys";

const card = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  item_count: 1,
  is_liked: false,
  likes: 0,
  is_saved: false,
  saves: 0,
  ...extra,
});

describe("applyCollectionPatch", () => {
  it("patches a single collection and ignores others", () => {
    expect(applyCollectionPatch(card("a"), "a", { likes: 3 })).toMatchObject({ likes: 3 });
    const other = card("b");
    expect(applyCollectionPatch(other, "a", { likes: 3 })).toBe(other);
  });

  it("patches paged collection lists", () => {
    const data = { pages: [{ items: [card("a"), card("b")], next: null }], pageParams: [1] };
    const out = applyCollectionPatch(data, "b", { is_liked: true, likes: 1 });
    expect(out.pages[0].items[0]).toMatchObject({ id: "a", is_liked: false });
    expect(out.pages[0].items[1]).toMatchObject({ id: "b", is_liked: true, likes: 1 });
  });

  it("patches nested collection entries but not other item types", () => {
    const entry = { id: "row", item_type: "collection", item: card("c") };
    const pick = { id: "c", item_type: "pick", item: { id: "c" } };
    const data = { pages: [{ items: [entry, pick], next: null }], pageParams: [1] };
    const out = applyCollectionPatch(data, "c", { is_saved: true });
    expect(out.pages[0].items[0]).toMatchObject({ item: { is_saved: true } });
    expect(out.pages[0].items[1]).toBe(pick);
  });

  it("passes through undefined and primitives", () => {
    expect(applyCollectionPatch(undefined, "a", {})).toBeUndefined();
    expect(applyCollectionPatch(5, "a", {})).toBe(5);
  });
});

describe("patchCollectionCaches", () => {
  it("updates detail and list caches but leaves other queries alone", () => {
    const qc = new QueryClient();
    qc.setQueryData(collectionKeys.detail("a"), card("a"));
    qc.setQueryData(collectionKeys.saved(), {
      pages: [{ items: [card("a")], next: null }],
      pageParams: [1],
    });
    qc.setQueryData(["profile-lists"], [{ id: "a", item_count: 9 }]);
    patchCollectionCaches(qc, "a", { saves: 4 });
    expect(qc.getQueryData<{ saves: number }>(collectionKeys.detail("a"))?.saves).toBe(4);
    expect(
      qc.getQueryData<{ pages: { items: { saves: number }[] }[] }>(collectionKeys.saved())?.pages[0]
        .items[0].saves,
    ).toBe(4);
    expect(qc.getQueryData<{ saves?: number }[]>(["profile-lists"])?.[0].saves).toBeUndefined();
  });
});

describe("toggle helpers", () => {
  it("toggles like and save counters without going negative", () => {
    expect(nextLikeState(false, 2)).toEqual({ is_liked: true, likes: 3 });
    expect(nextLikeState(true, 0)).toEqual({ is_liked: false, likes: 0 });
    expect(nextCollectionSaveState(false, 0)).toEqual({ is_saved: true, saves: 1 });
    expect(nextCollectionSaveState(true, 1)).toEqual({ is_saved: false, saves: 0 });
  });
});

describe("privacy and name patches", () => {
  it("patches privacy, shared_with and name on cards and member entries", () => {
    const entry = { id: "row", item_type: "collection", item: card("c", { privacy: "Public" }) };
    const data = { pages: [{ items: [card("a", { privacy: "Public" }), entry], next: null }], pageParams: [1] };
    const out = applyCollectionPatch(data, "c", {
      privacy: "Specific People",
      shared_with: ["u1"],
      name: "New",
    });
    expect(out.pages[0].items[0]).toMatchObject({ privacy: "Public" });
    expect(out.pages[0].items[1]).toMatchObject({
      item: { privacy: "Specific People", shared_with: ["u1"], name: "New" },
    });
  });
});

describe("applyCollectionRemoval", () => {
  it("removes from arrays and paged lists, including member entries", () => {
    const entry = { id: "row", item_type: "collection", item: card("c") };
    const pick = { id: "c", item_type: "pick", item: { id: "c" } };
    expect(applyCollectionRemoval([card("a"), card("b")], "a")).toEqual([card("b")]);
    const data = { pages: [{ items: [card("a"), entry, pick], next: null }], pageParams: [1] };
    const out = applyCollectionRemoval(data, "c");
    expect(out.pages[0].items).toEqual([card("a"), pick]);
  });

  it("leaves a single detail object and unrelated data alone", () => {
    const detail = card("a");
    expect(applyCollectionRemoval(detail, "a")).toBe(detail);
    expect(applyCollectionRemoval(undefined, "a")).toBeUndefined();
  });

  it("removes from every cached query and drops the detail query", () => {
    const qc = new QueryClient();
    qc.setQueryData(collectionKeys.mine("root"), [card("a"), card("b")]);
    qc.setQueryData(collectionKeys.detail("a"), card("a"));
    removeCollectionFromCaches(qc, "a");
    expect(qc.getQueryData(collectionKeys.mine("root"))).toEqual([card("b")]);
    expect(qc.getQueryData(collectionKeys.detail("a"))).toBeUndefined();
  });
});
