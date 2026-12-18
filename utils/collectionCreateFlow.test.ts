import { useCreateCollectionStore } from "@/stores/useCreateCollectionStore";
import { useSaveToCollectionStore } from "@/stores/useSaveToCollectionStore";
import {
  NESTED_DISMISS_DELAY_MS,
  closeSaveAfterCreate,
  closeSaveAfterCreateDelayed,
  isSaveFlowRequest,
  openCreateOverSave,
} from "./collectionCreateFlow";

const item = { type: "pick", id: "p1" } as const;

beforeEach(() => {
  useCreateCollectionStore.setState({ request: null });
  useSaveToCollectionStore.setState({ pending: null });
});

describe("openCreateOverSave", () => {
  it("opens the create sheet with the item and parent, leaving the save sheet open", () => {
    useSaveToCollectionStore.getState().open(item);
    openCreateOverSave(item, { id: "c1", name: "Cafes" });
    expect(useCreateCollectionStore.getState().request).toEqual({
      itemType: "pick",
      itemId: "p1",
      parentId: "c1",
      parentName: "Cafes",
    });
    expect(useSaveToCollectionStore.getState().pending).toEqual(item);
  });
});

describe("closeSaveAfterCreate", () => {
  it("closes the save sheet when the create filed an item", () => {
    useSaveToCollectionStore.getState().open(item);
    closeSaveAfterCreate({ itemType: "pick", itemId: "p1" });
    expect(useSaveToCollectionStore.getState().pending).toBeNull();
  });

  it("leaves the save sheet alone when no item was filed", () => {
    useSaveToCollectionStore.getState().open(item);
    closeSaveAfterCreate(null);
    closeSaveAfterCreate({});
    expect(useSaveToCollectionStore.getState().pending).toEqual(item);
  });
});

describe("isSaveFlowRequest", () => {
  it("is true only when an item is being filed", () => {
    expect(isSaveFlowRequest({ itemType: "pick", itemId: "p1" })).toBe(true);
    expect(isSaveFlowRequest(null)).toBe(false);
    expect(isSaveFlowRequest({})).toBe(false);
    expect(isSaveFlowRequest({ parentId: "c1", parentName: "Cafes" })).toBe(false);
  });
});

describe("closeSaveAfterCreateDelayed", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("closes the save sheet only after the nested dismiss delay", () => {
    useSaveToCollectionStore.getState().open(item);
    closeSaveAfterCreateDelayed({ itemType: "pick", itemId: "p1" });
    jest.advanceTimersByTime(NESTED_DISMISS_DELAY_MS - 1);
    expect(useSaveToCollectionStore.getState().pending).toEqual(item);
    jest.advanceTimersByTime(1);
    expect(useSaveToCollectionStore.getState().pending).toBeNull();
  });

  it("does nothing once cancelled", () => {
    useSaveToCollectionStore.getState().open(item);
    const cancel = closeSaveAfterCreateDelayed({ itemType: "pick", itemId: "p1" });
    cancel();
    jest.advanceTimersByTime(NESTED_DISMISS_DELAY_MS * 2);
    expect(useSaveToCollectionStore.getState().pending).toEqual(item);
  });

  it("ignores requests that did not file an item", () => {
    useSaveToCollectionStore.getState().open(item);
    closeSaveAfterCreateDelayed(null);
    closeSaveAfterCreateDelayed({ parentId: "c1" });
    jest.advanceTimersByTime(NESTED_DISMISS_DELAY_MS * 2);
    expect(useSaveToCollectionStore.getState().pending).toEqual(item);
  });
});
