import { resolveOptimisticFollowerCount } from "./followerCount";

describe("resolveOptimisticFollowerCount", () => {
  it("returns the base count when follow state matches the snapshot", () => {
    expect(resolveOptimisticFollowerCount(10, false, false)).toBe(10);
    expect(resolveOptimisticFollowerCount(10, true, true)).toBe(10);
  });

  it("increments when following from an unfollowed snapshot", () => {
    expect(resolveOptimisticFollowerCount(10, false, true)).toBe(11);
  });

  it("decrements when unfollowing from a followed snapshot", () => {
    expect(resolveOptimisticFollowerCount(10, true, false)).toBe(9);
  });

  it("never goes below zero", () => {
    expect(resolveOptimisticFollowerCount(0, true, false)).toBe(0);
  });

  it("treats invalid base counts as zero", () => {
    expect(resolveOptimisticFollowerCount(Number.NaN, false, true)).toBe(1);
    expect(resolveOptimisticFollowerCount(-3, false, false)).toBe(0);
  });
});
