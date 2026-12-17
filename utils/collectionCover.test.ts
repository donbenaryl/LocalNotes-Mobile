import { isSingleCover, toCoverSlots, toSplitSlots } from "@/utils/collectionCover";

describe("isSingleCover", () => {
  it("is true only for exactly one entry", () => {
    expect(isSingleCover(["a"])).toBe(true);
    expect(isSingleCover([null])).toBe(true);
    expect(isSingleCover([])).toBe(false);
    expect(isSingleCover(null)).toBe(false);
    expect(isSingleCover(undefined)).toBe(false);
    expect(isSingleCover(["a", "b"])).toBe(false);
  });
});

describe("toCoverSlots", () => {
  it("pads 0 images to 4 empty slots", () => {
    expect(toCoverSlots([])).toEqual([null, null, null, null]);
    expect(toCoverSlots(undefined)).toEqual([null, null, null, null]);
  });

  it("pads 1-3 images and keeps order", () => {
    expect(toCoverSlots(["a"])).toEqual(["a", null, null, null]);
    expect(toCoverSlots(["a", null, "c"])).toEqual(["a", null, "c", null]);
  });

  it("drops entries beyond 4 and treats empty strings as missing", () => {
    expect(toCoverSlots(["a", "", "c", "d", "e"])).toEqual(["a", null, "c", "d"]);
  });
});

describe("toSplitSlots", () => {
  it("always returns 2 slots, padding gaps with null", () => {
    expect(toSplitSlots(undefined)).toEqual([null, null]);
    expect(toSplitSlots(["a"])).toEqual(["a", null]);
    expect(toSplitSlots(["a", "", "c", "d"])).toEqual(["a", null]);
  });
});
