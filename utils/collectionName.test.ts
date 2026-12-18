import {
  canSaveCollection,
  canSaveCollectionEdit,
  isCollectionNameValid,
  normalizeCollectionDescription,
  normalizeCollectionName,
} from "@/utils/collectionName";

describe("collection name", () => {
  it("trims", () => expect(normalizeCollectionName("  Food ")).toBe("Food"));
  it("rejects empty and whitespace", () => {
    expect(isCollectionNameValid("")).toBe(false);
    expect(isCollectionNameValid("   ")).toBe(false);
  });
  it("accepts up to 30 chars and rejects 31", () => {
    expect(isCollectionNameValid("a".repeat(30))).toBe(true);
    expect(isCollectionNameValid("a".repeat(31))).toBe(false);
  });
});

describe("collection description", () => {
  it("trims", () => expect(normalizeCollectionDescription("  Best spots \n")).toBe("Best spots"));
  it("turns whitespace-only into empty", () => expect(normalizeCollectionDescription("   ")).toBe(""));
});

describe("canSaveCollection", () => {
  const base = { name: "Food", privacy: "Private", sharedCount: 0, pending: false };
  it("allows a valid private collection", () => expect(canSaveCollection(base)).toBe(true));
  it("blocks invalid name", () => expect(canSaveCollection({ ...base, name: " " })).toBe(false));
  it("blocks while pending", () => expect(canSaveCollection({ ...base, pending: true })).toBe(false));
  it("requires people for Specific People", () => {
    const shared = { ...base, privacy: "Specific People" };
    expect(canSaveCollection(shared)).toBe(false);
    expect(canSaveCollection({ ...shared, sharedCount: 1 })).toBe(true);
  });
});

describe("canSaveCollectionEdit", () => {
  const base = {
    name: "Food",
    description: "Best spots",
    initialName: "Food",
    initialDescription: "Best spots",
    pending: false,
  };
  it("blocks when nothing changed", () => expect(canSaveCollectionEdit(base)).toBe(false));
  it("ignores whitespace-only differences", () =>
    expect(canSaveCollectionEdit({ ...base, name: " Food ", description: "Best spots " })).toBe(false));
  it("allows a name change", () => expect(canSaveCollectionEdit({ ...base, name: "Eats" })).toBe(true));
  it("allows a description-only change", () =>
    expect(canSaveCollectionEdit({ ...base, description: "" })).toBe(true));
  it("blocks an empty name", () => expect(canSaveCollectionEdit({ ...base, name: " " })).toBe(false));
  it("blocks while pending", () =>
    expect(canSaveCollectionEdit({ ...base, name: "Eats", pending: true })).toBe(false));
});
