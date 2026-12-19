import { resolveChromeHeight } from "@/utils/sectionChrome";

describe("resolveChromeHeight", () => {
  it("returns the measured height when the part is shown", () => {
    expect(resolveChromeHeight(false, 56)).toBe(56);
  });

  it("returns 0 when the part is hidden, ignoring a stale measurement", () => {
    expect(resolveChromeHeight(true, 56)).toBe(0);
  });
});
