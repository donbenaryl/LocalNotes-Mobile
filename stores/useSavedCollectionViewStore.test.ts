import { useSavedCollectionViewStore } from "@/stores/useSavedCollectionViewStore";

describe("useSavedCollectionViewStore", () => {
  afterEach(() => useSavedCollectionViewStore.getState().close());

  it("shows the grid by default", () => {
    expect(useSavedCollectionViewStore.getState().collectionId).toBeNull();
  });

  it("opens a collection and closes back to the grid", () => {
    useSavedCollectionViewStore.getState().open("c1");
    expect(useSavedCollectionViewStore.getState().collectionId).toBe("c1");
    useSavedCollectionViewStore.getState().close();
    expect(useSavedCollectionViewStore.getState().collectionId).toBeNull();
  });

  it("switches directly to a sub-collection", () => {
    useSavedCollectionViewStore.getState().open("c1");
    useSavedCollectionViewStore.getState().open("c2");
    expect(useSavedCollectionViewStore.getState().collectionId).toBe("c2");
  });
});
