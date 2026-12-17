import { getAndroidSheetBottomInset } from "./androidSheetInset";

describe("getAndroidSheetBottomInset", () => {
  it("returns the uncovered part of a 3-button nav bar on Android", () => {
    expect(getAndroidSheetBottomInset("android", 48)).toBe(24);
  });

  it("returns 0 for small gesture-nav insets on Android", () => {
    expect(getAndroidSheetBottomInset("android", 16)).toBe(0);
    expect(getAndroidSheetBottomInset("android", 0)).toBe(0);
  });

  it("returns 0 on iOS regardless of inset", () => {
    expect(getAndroidSheetBottomInset("ios", 34)).toBe(0);
  });
});
