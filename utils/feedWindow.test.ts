import {
  chunk,
  getInitialBlockState,
  INITIAL_MOUNTED_BLOCKS,
  FEED_WINDOW_UNMOUNT_MARGIN_RATIO,
  isNearViewport,
  isNearWindow,
  shouldLoadMore,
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

describe("chunk", () => {
  it("splits into consecutive chunks with a short tail", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it("returns no chunks for an empty list", () => {
    expect(chunk([], 3)).toEqual([]);
  });

  it("treats a size below 1 as one item per chunk", () => {
    expect(chunk([1, 2], 0)).toEqual([[1], [2]]);
  });
});

describe("shouldLoadMore", () => {
  it("loads when scrolled near the bottom of a long feed", () => {
    expect(
      shouldLoadMore({ distanceFromBottom: 100, contentHeight: 5000, viewportHeight: 800 }),
    ).toBe(true);
  });

  it("does not load while far from the bottom", () => {
    expect(
      shouldLoadMore({ distanceFromBottom: 1200, contentHeight: 5000, viewportHeight: 800 }),
    ).toBe(false);
  });

  it("does not load on short content such as a skeleton", () => {
    expect(
      shouldLoadMore({ distanceFromBottom: 0, contentHeight: 900, viewportHeight: 800 }),
    ).toBe(false);
  });

  it("does not load before the viewport is measured", () => {
    expect(
      shouldLoadMore({ distanceFromBottom: 0, contentHeight: 5000, viewportHeight: 0 }),
    ).toBe(false);
  });
});

describe("getInitialBlockState", () => {
  it("mounts the first blocks and spaces the rest by item count", () => {
    expect(getInitialBlockState(0, 2, 300)).toEqual({ initialNear: true, estimatedHeight: 600 });
    expect(getInitialBlockState(INITIAL_MOUNTED_BLOCKS, 1, 300)).toEqual({
      initialNear: false,
      estimatedHeight: 300,
    });
  });
});

describe("isNearWindow horizontal check", () => {
  const win = { ...base, y: 100, width: 400, windowWidth: 400 };
  it("is near when horizontally on screen", () => {
    expect(isNearWindow({ ...win, x: 0 })).toBe(true);
  });
  it("is not near on an off-screen pager page", () => {
    expect(isNearWindow({ ...win, x: 400 })).toBe(false);
    expect(isNearWindow({ ...win, x: -400 })).toBe(false);
  });
});
