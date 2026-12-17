import { isCollectionNameValid, normalizeCollectionName } from "@/utils/collectionName";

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
