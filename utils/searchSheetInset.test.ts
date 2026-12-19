import { getFilterHeaderInset } from "@/utils/searchSheetInset";

describe("getFilterHeaderInset", () => {
  it("returns 0 until both measurements exist", () => {
    expect(getFilterHeaderInset(null, 100, 12)).toBe(0);
    expect(getFilterHeaderInset(200, null, 12)).toBe(0);
  });

  it("is the header overlap plus clearance", () => {
    expect(getFilterHeaderInset(220, 100, 12)).toBe(132);
  });

  it("clamps a header that ends above the stage to the clearance", () => {
    expect(getFilterHeaderInset(80, 100, 12)).toBe(12);
  });
});
