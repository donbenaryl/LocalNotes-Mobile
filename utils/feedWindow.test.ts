import {
  FEED_WINDOW_UNMOUNT_MARGIN_RATIO,
  isNearViewport,
  isNearWindow,
} from "./feedWindow";

const base = { height: 500, viewportHeight: 1000 };

describe("isNearViewport", () => {
  it("is near when inside the viewport", () => {
    expect(isNearViewport({ ...base, contentY: 200, scrollY: 0 })).toBe(true);
  });

  it("stays near within the margin below the viewport", () => {
    // viewport ends at 1000, margin 1500 -> mounted up to 2500
    expect(isNearViewport({ ...base, contentY: 2400, scrollY: 0 })).toBe(true);
  });

  it("is far past the margin below the viewport", () => {
    expect(isNearViewport({ ...base, contentY: 2600, scrollY: 0 })).toBe(false);
  });

  it("is far when scrolled well past it", () => {
    expect(isNearViewport({ ...base, contentY: 0, scrollY: 3000 })).toBe(false);
  });

  it("stays near within the margin above the viewport", () => {
    expect(isNearViewport({ ...base, contentY: 1100, scrollY: 3000 })).toBe(true);
  });
});

describe("isNearViewport hysteresis", () => {
  it("a block just past the mount margin is still inside the unmount margin", () => {
    const input = { ...base, contentY: 2600, scrollY: 0 };
    expect(isNearViewport(input)).toBe(false);
    expect(
      isNearViewport({ ...input, marginRatio: FEED_WINDOW_UNMOUNT_MARGIN_RATIO }),
    ).toBe(true);
  });

  it("is far past the unmount margin", () => {
    expect(
      isNearViewport({
        ...base,
        contentY: 3600,
        scrollY: 0,
        marginRatio: FEED_WINDOW_UNMOUNT_MARGIN_RATIO,
      }),
    ).toBe(false);
  });
});

describe("isNearWindow", () => {
  it("is near when on screen", () => {
    expect(isNearWindow({ ...base, y: 100 })).toBe(true);
  });
  it("is near within the margin below and above", () => {
    expect(isNearWindow({ ...base, y: 2400 })).toBe(true);
    expect(isNearWindow({ ...base, y: -1900 })).toBe(true);
  });
  it("is far beyond the margin", () => {
    expect(isNearWindow({ ...base, y: 2600 })).toBe(false);
    expect(isNearWindow({ ...base, y: -2100 })).toBe(false);
  });
});
