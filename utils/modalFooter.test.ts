import { footerBottomPadding } from "./modalFooter";

describe("footerBottomPadding", () => {
  it("keeps the home-indicator inset when the keyboard is closed", () => {
    expect(footerBottomPadding(34, 0)).toBe(42);
  });

  it("drops the inset when the keyboard is fully open", () => {
    expect(footerBottomPadding(34, 1)).toBe(8);
  });

  it("interpolates while the keyboard animates", () => {
    expect(footerBottomPadding(34, 0.5)).toBe(25);
  });

  it("clamps out-of-range progress", () => {
    expect(footerBottomPadding(34, -1)).toBe(42);
    expect(footerBottomPadding(34, 2)).toBe(8);
  });

  it("handles devices without a bottom inset", () => {
    expect(footerBottomPadding(0, 0.3)).toBe(8);
  });
});
