import { useSaveToCollectionStore } from "@/stores/useSaveToCollectionStore";

describe("useSaveToCollectionStore", () => {
  afterEach(() => useSaveToCollectionStore.getState().close());

  it("holds the pending item until closed", () => {
    const item = { type: "pick" as const, id: "p1", preview: { title: "Ramen" } };
    useSaveToCollectionStore.getState().open(item);
    expect(useSaveToCollectionStore.getState().pending).toBe(item);
    useSaveToCollectionStore.getState().close();
    expect(useSaveToCollectionStore.getState().pending).toBeNull();
  });

  it("replaces the pending item when opened again", () => {
    useSaveToCollectionStore.getState().open({ type: "list", id: "l1" });
    useSaveToCollectionStore.getState().open({ type: "business", id: "b1" });
    expect(useSaveToCollectionStore.getState().pending?.id).toBe("b1");
  });
});
