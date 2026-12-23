import {
  countSharedItems,
  EMPTY_SHARED_BY_ME,
  EMPTY_SHARED_WITH_ME,
  normalizeSharedByMe,
  normalizeSharedWithMe,
} from "./sharedBuckets";

describe("normalizeSharedWithMe", () => {
  it("fills missing buckets, including collections", () => {
    expect(normalizeSharedWithMe(undefined)).toEqual(EMPTY_SHARED_WITH_ME);
    expect(normalizeSharedWithMe({ lists: [] }).collections).toEqual([]);
  });
});

describe("normalizeSharedByMe", () => {
  it("fills missing buckets, including collections", () => {
    expect(normalizeSharedByMe(undefined)).toEqual(EMPTY_SHARED_BY_ME);
    expect(normalizeSharedByMe({ picks: [] }).collections).toEqual([]);
  });
});

describe("countSharedItems", () => {
  it("is 0 for empty payloads", () => {
    expect(countSharedItems(EMPTY_SHARED_WITH_ME)).toBe(0);
  });

  it("includes collections in the total", () => {
    expect(
      countSharedItems({
        lists: [{}],
        picks: [],
        offers: [],
        businesses: [],
        profiles: [],
        collections: [{}, {}],
      }),
    ).toBe(3);
  });
});
