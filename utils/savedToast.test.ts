import { useToastStore } from "@/stores/useToastStore";
import { useSaveToCollectionStore } from "@/stores/useSaveToCollectionStore";
import { showSavedToast, showSavedToCollectionToast } from "@/utils/savedToast";

const t = (key: string) => key;

describe("showSavedToast", () => {
  afterEach(() => {
    useToastStore.getState().clear();
    useSaveToCollectionStore.getState().close();
  });

  it("shows a success toast with an Add to collection action", () => {
    showSavedToast({ type: "pick", id: "p1" }, t);
    const [toast] = useToastStore.getState().toasts;
    expect(toast.type).toBe("success");
    expect(toast.message).toBe("collections.toast.saved");
    expect(toast.action?.label).toBe("collections.toast.addToCollection");
    expect(toast.duration).toBe(5000);
  });

  it("opens the sheet for the saved item when the action is pressed", () => {
    const item = { type: "business" as const, id: "b1" };
    showSavedToast(item, t);
    useToastStore.getState().toasts[0].action?.onPress();
    expect(useSaveToCollectionStore.getState().pending).toBe(item);
  });
});

describe("showSavedToast for a saved collection", () => {
  afterEach(() => {
    useToastStore.getState().clear();
    useSaveToCollectionStore.getState().close();
  });

  it("opens the sheet with the collection item", () => {
    showSavedToast({ type: "collection", id: "c1" }, t);
    useToastStore.getState().toasts[0].action?.onPress();
    expect(useSaveToCollectionStore.getState().pending).toEqual({ type: "collection", id: "c1" });
  });
});

describe("showSavedToCollectionToast", () => {
  afterEach(() => useToastStore.getState().clear());

  it("includes the collection name and has no action", () => {
    showSavedToCollectionToast("Food", (key, o) => `${key}:${o.name}`);
    const [toast] = useToastStore.getState().toasts;
    expect(toast.message).toBe("collections.toast.savedTo:Food");
    expect(toast.action).toBeUndefined();
  });
});
