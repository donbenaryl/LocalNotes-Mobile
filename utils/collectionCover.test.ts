import { coverInitial, compactCoverImages, hasCoverImage, toSheetCoverImages, latestCoverImage, isSingleCover, toCoverSlots, toSplitImages, splitTileLayout } from "@/utils/collectionCover";

describe("isSingleCover", () => {
  it("is true only for exactly one entry", () => {
    expect(isSingleCover(["a"])).toBe(true);
    expect(isSingleCover([null])).toBe(false);
    expect(isSingleCover([])).toBe(false);
    expect(isSingleCover(null)).toBe(false);
    expect(isSingleCover(undefined)).toBe(false);
    expect(isSingleCover(["a", "b"])).toBe(false);
  });

  it("is true when only one real image exists among several entries", () => {
    expect(isSingleCover([null, "b", null])).toBe(true);
    expect(isSingleCover(["", "b"])).toBe(true);
    expect(isSingleCover([null, null])).toBe(false);
  });
});

describe("compactCoverImages", () => {
  it("drops null, undefined and empty entries, keeping order", () => {
    expect(compactCoverImages(["a", null, "", undefined, "c"])).toEqual(["a", "c"]);
    expect(compactCoverImages(null)).toEqual([]);
  });
});

describe("toCoverSlots", () => {
  it("pads 0 images to 4 empty slots", () => {
    expect(toCoverSlots([])).toEqual([null, null, null, null]);
    expect(toCoverSlots(undefined)).toEqual([null, null, null, null]);
  });

  it("pads 1-3 images and keeps order", () => {
    expect(toCoverSlots(["a"])).toEqual(["a", null, null, null]);
    expect(toCoverSlots(["a", null, "c"])).toEqual(["a", "c", null, null]);
    expect(toCoverSlots([null, "b"])).toEqual(["b", null, null, null]);
  });

  it("drops entries beyond 4 and treats empty strings as missing", () => {
    expect(toCoverSlots(["a", "", "c", "d", "e"])).toEqual(["a", "c", "d", "e"]);
    expect(toCoverSlots(["a", "b", "c", "d", "e"])).toEqual(["a", "b", "c", "d"]);
  });
});

describe("hasCoverImage", () => {
  it("is true only when a real image exists", () => {
    expect(hasCoverImage(["a"])).toBe(true);
    expect(hasCoverImage([null, "", undefined])).toBe(false);
    expect(hasCoverImage([])).toBe(false);
    expect(hasCoverImage(null)).toBe(false);
  });
});

describe("toSplitImages", () => {
  it("returns up to 2 real images without padding", () => {
    expect(toSplitImages(undefined)).toEqual([]);
    expect(toSplitImages(["a"])).toEqual(["a"]);
    expect(toSplitImages(["a", "", "c", "d", "e", "f"])).toEqual(["a", "c", "d", "e"]);
    expect(toSplitImages([null, "b"])).toEqual(["b"]);
  });
});

describe("latestCoverImage", () => {
  it("returns the first real image, skipping gaps", () => {
    expect(latestCoverImage([null, "", "b", "c"])).toBe("b");
  });

  it("returns null when there is none", () => {
    expect(latestCoverImage([null, null])).toBeNull();
    expect(latestCoverImage(undefined)).toBeNull();
  });
});

describe("toSheetCoverImages", () => {
  it("returns 0, 1, 2 or 4 images", () => {
    expect(toSheetCoverImages([])).toEqual([]);
    expect(toSheetCoverImages(null)).toEqual([]);
    expect(toSheetCoverImages(["a"])).toEqual(["a"]);
    expect(toSheetCoverImages(["a", "b"])).toEqual(["a", "b"]);
    expect(toSheetCoverImages(["a", "b", "c"])).toEqual(["a", "b"]);
    expect(toSheetCoverImages(["a", "b", "c", "d"])).toEqual(["a", "b", "c", "d"]);
    expect(toSheetCoverImages(["a", "b", "c", "d", "e"])).toEqual(["a", "b", "c", "d"]);
    expect(toSheetCoverImages([null, "", "b", undefined, "c"])).toEqual(["b", "c"]);
  });
});

describe("splitTileLayout", () => {
  const layout = (n: number) => splitTileLayout(n, 200, 2, 4, 10, 3);
  it("returns one tile per image up to 4", () => {
    expect([0, 1, 2, 3, 4, 5].map((n) => layout(n).length)).toEqual([0, 1, 2, 3, 4, 4]);
  });
  it("3 images: left full height, right column of 2 stacked", () => {
    const [l, rt, rb] = layout(3);
    expect(l).toMatchObject({ left: 0, top: 0, width: 98, height: 100 });
    expect(rt).toMatchObject({ left: 102, top: 0, width: 98, height: 48 });
    expect(rb).toMatchObject({ left: 102, top: 52, width: 98, height: 48 });
    expect(l.borderTopLeftRadius).toBe(10);
    expect(l.borderTopRightRadius).toBe(3);
    expect(rt.borderTopRightRadius).toBe(10);
    expect(rt.borderBottomRightRadius).toBe(3);
    expect(rb.borderBottomRightRadius).toBe(10);
  });
  it("4 images: 2x2 grid with outer radius on outer corners only", () => {
    const t = layout(4);
    expect(t.map((r) => [r.left, r.top])).toEqual([[0, 0], [102, 0], [0, 52], [102, 52]]);
    expect(t[3].borderBottomRightRadius).toBe(10);
    expect(t[3].borderTopLeftRadius).toBe(3);
  });
});

describe("coverInitial", () => {
  it("returns the uppercased first character", () => {
    expect(coverInitial("coffee spots")).toBe("C");
    expect(coverInitial("  Brunch")).toBe("B");
    expect(coverInitial("éclair")).toBe("É");
  });
  it("keeps whole code points", () => {
    expect(coverInitial("😀 fun")).toBe("😀");
  });
  it("is empty for blank input", () => {
    expect(coverInitial("")).toBe("");
    expect(coverInitial("   ")).toBe("");
    expect(coverInitial(null)).toBe("");
    expect(coverInitial(undefined)).toBe("");
  });
});
