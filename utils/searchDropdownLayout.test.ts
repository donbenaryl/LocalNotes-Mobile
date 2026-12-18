import {
  MIN_DROPDOWN_HEIGHT,
  computeDropdownMaxHeight,
  reasonKeyForSource,
} from "./searchDropdownLayout";

describe("computeDropdownMaxHeight", () => {
  it("returns the space between the dropdown top and the keyboard", () => {
    expect(
      computeDropdownMaxHeight({
        windowHeight: 800,
        topY: 100,
        keyboardHeight: 300,
      }),
    ).toBe(400);
  });

  it("never goes below the minimum", () => {
    expect(
      computeDropdownMaxHeight({
        windowHeight: 600,
        topY: 400,
        keyboardHeight: 300,
      }),
    ).toBe(MIN_DROPDOWN_HEIGHT);
  });
});

describe("reasonKeyForSource", () => {
  it("maps known sources to locale keys", () => {
    expect(reasonKeyForSource("trending")).toBe("search.trendingNow");
    expect(reasonKeyForSource("popular_city")).toBe("search.popularIn");
  });

  it("returns null for prefix matches", () => {
    expect(reasonKeyForSource("prefix")).toBeNull();
  });
});
