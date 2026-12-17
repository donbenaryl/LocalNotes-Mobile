import { buildCountLabel } from "./savedTabLabel";

describe("buildCountLabel", () => {
  it("omits the count while pending", () => {
    expect(buildCountLabel("Businesses", 0, true)).toBe("Businesses");
  });

  it("appends the count once loaded, including zero", () => {
    expect(buildCountLabel("Businesses", 5, false)).toBe("Businesses 5");
    expect(buildCountLabel("Picks", 0, false)).toBe("Picks 0");
  });
});
