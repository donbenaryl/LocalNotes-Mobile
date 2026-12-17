import { useCreateCollectionStore } from "@/stores/useCreateCollectionStore";

describe("useCreateCollectionStore", () => {
  afterEach(() => useCreateCollectionStore.getState().close());

  it("is closed by default", () => {
    expect(useCreateCollectionStore.getState().request).toBeNull();
  });

  it("opens with an empty request when no context is given", () => {
    useCreateCollectionStore.getState().open();
    expect(useCreateCollectionStore.getState().request).toEqual({});
  });

  it("holds parent and item context until closed", () => {
    const request = { parentId: "c1", parentName: "Food", itemType: "pick" as const, itemId: "p1" };
    useCreateCollectionStore.getState().open(request);
    expect(useCreateCollectionStore.getState().request).toBe(request);
    useCreateCollectionStore.getState().close();
    expect(useCreateCollectionStore.getState().request).toBeNull();
  });

  it("replaces the request when opened again", () => {
    useCreateCollectionStore.getState().open({ parentId: "c1" });
    useCreateCollectionStore.getState().open({ itemType: "list", itemId: "l1" });
    expect(useCreateCollectionStore.getState().request).toEqual({ itemType: "list", itemId: "l1" });
  });
});
