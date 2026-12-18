import {
  PAGER_HIGHLIGHT_THRESHOLD,
  resolvePagerHighlightIndex,
} from "./pagerHighlight";

const PAGES = 5;

describe("resolvePagerHighlightIndex", () => {
  it("stays on the anchor page at rest", () => {
    expect(resolvePagerHighlightIndex(1, 0, 1, PAGES)).toBe(1);
  });

  it("stays on the anchor until the drag passes the threshold", () => {
    expect(
      resolvePagerHighlightIndex(1, PAGER_HIGHLIGHT_THRESHOLD - 0.01, 1, PAGES),
    ).toBe(1);
    // Backwards: position is the previous page, offset counts down from 1.
    expect(resolvePagerHighlightIndex(0, 0.9, 1, PAGES)).toBe(1);
  });

  it("switches forward once the drag passes the threshold", () => {
    expect(resolvePagerHighlightIndex(1, 0.2, 1, PAGES)).toBe(2);
    expect(resolvePagerHighlightIndex(1, 0.99, 1, PAGES)).toBe(2);
    expect(resolvePagerHighlightIndex(2, 0, 1, PAGES)).toBe(2);
  });

  it("switches backward at the same threshold as forward", () => {
    // 1 + (-0.2) = 0.8: 20% into a backwards drag.
    expect(resolvePagerHighlightIndex(0, 0.8, 1, PAGES)).toBe(0);
    expect(resolvePagerHighlightIndex(0, 0.1, 1, PAGES)).toBe(0);
  });

  it("springs back when an abandoned drag returns under the threshold", () => {
    expect(resolvePagerHighlightIndex(1, 0.3, 1, PAGES)).toBe(2);
    expect(resolvePagerHighlightIndex(1, 0.05, 1, PAGES)).toBe(1);
  });

  it("clamps to the first and last page", () => {
    expect(resolvePagerHighlightIndex(0, 0, 0, PAGES)).toBe(0);
    expect(resolvePagerHighlightIndex(-1, 0.7, 0, PAGES)).toBe(0);
    expect(resolvePagerHighlightIndex(4, 0.5, 4, PAGES)).toBe(4);
  });

  it("falls back to the nearest page for jumps of more than one page", () => {
    expect(resolvePagerHighlightIndex(3, 0.2, 0, PAGES)).toBe(3);
    expect(resolvePagerHighlightIndex(2, 0.6, 0, PAGES)).toBe(3);
    expect(resolvePagerHighlightIndex(0, 0.4, 3, PAGES)).toBe(0);
  });

  it("uses the default threshold when none or undefined is passed", () => {
    const cases: [number, number, number][] = [
      [1, PAGER_HIGHLIGHT_THRESHOLD + 0.01, 1],
      [1, PAGER_HIGHLIGHT_THRESHOLD - 0.01, 1],
      [0, 1 - PAGER_HIGHLIGHT_THRESHOLD - 0.01, 1],
      [0, 1 - PAGER_HIGHLIGHT_THRESHOLD + 0.01, 1],
    ];
    for (const [position, offset, anchor] of cases) {
      const explicit = resolvePagerHighlightIndex(
        position,
        offset,
        anchor,
        PAGES,
        PAGER_HIGHLIGHT_THRESHOLD,
      );
      expect(resolvePagerHighlightIndex(position, offset, anchor, PAGES)).toBe(
        explicit,
      );
      expect(
        resolvePagerHighlightIndex(position, offset, anchor, PAGES, undefined),
      ).toBe(explicit);
    }
  });

  it("returns 0 when there are no pages", () => {
    expect(resolvePagerHighlightIndex(0, 0, 0, 0)).toBe(0);
  });
});
