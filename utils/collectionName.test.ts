import { canSaveCollection, isCollectionNameValid, normalizeCollectionName } from "@/utils/collectionName";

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
