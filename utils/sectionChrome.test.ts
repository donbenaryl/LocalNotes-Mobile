import { resolveChromeHeight, sumChromeHeights } from "@/utils/sectionChrome";

describe("resolveChromeHeight", () => {
  it("returns the measured height when the part is shown", () => {
    expect(resolveChromeHeight(false, 56)).toBe(56);
  });

  it("returns 0 when the part is hidden, ignoring a stale measurement", () => {
    expect(resolveChromeHeight(true, 56)).toBe(0);
  });
});

describe("sumChromeHeights", () => {
  it("adds every part", () => {
    expect(sumChromeHeights(40, 0, 16)).toBe(56);
  });

  it("is 0 with no parts", () => {
    expect(sumChromeHeights()).toBe(0);
  });
});
