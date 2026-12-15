import {
  getSuggestedVibes,
  hasVibeTag,
  toggleVibeTag,
} from "@/utils/categoryVibes";

describe("getSuggestedVibes", () => {
  it("returns an empty list when nothing is selected", () => {
    expect(getSuggestedVibes([])).toEqual([]);
  });

  it("de-duplicates across categories, case-insensitively, keeping order", () => {
    expect(
      getSuggestedVibes([
        { vibes: ["Lively", "Social"] },
        { vibes: ["social", "Festive"] },
        {},
      ]),
    ).toEqual(["Lively", "Social", "Festive"]);
  });
});

describe("toggleVibeTag", () => {
  it("adds a vibe that is not yet a tag", () => {
    expect(toggleVibeTag(["Cozy"], "Lively")).toEqual(["Cozy", "Lively"]);
  });

  it("removes a vibe that is already a tag, ignoring case", () => {
    expect(toggleVibeTag(["cozy", "Lively"], "Cozy")).toEqual(["Lively"]);
  });

  it("ignores empty and over-long vibes", () => {
    expect(toggleVibeTag(["Cozy"], "  ")).toEqual(["Cozy"]);
    expect(toggleVibeTag([], "x".repeat(25))).toEqual([]);
  });
});

describe("hasVibeTag", () => {
  it("matches case-insensitively", () => {
    expect(hasVibeTag(["Worth Sharing"], "worth sharing")).toBe(true);
    expect(hasVibeTag(["Cozy"], "Lively")).toBe(false);
  });
});
