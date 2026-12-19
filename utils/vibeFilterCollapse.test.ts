import {
  capVibes,
  countFirstRow,
  hiddenCount,
  MAX_VIBES_PER_SECTION,
} from "./vibeFilterCollapse";

const many = Array.from({ length: 15 }, (_, i) => `v${i}`);

describe("capVibes", () => {
  it("caps to 10 with an empty query", () => {
    expect(capVibes(many, "")).toHaveLength(MAX_VIBES_PER_SECTION);
  });
  it("keeps all matches when searching", () => {
    expect(capVibes(many, "v")).toHaveLength(15);
  });
});

describe("countFirstRow", () => {
  it("counts chips on the first row", () => {
    expect(countFirstRow([0, 0, 0, 0, 40, 40, 40, 80, 80, 80])).toBe(4);
  });
  it("handles a single row and empty input", () => {
    expect(countFirstRow([0, 0.5, 0])).toBe(3);
    expect(countFirstRow([])).toBe(0);
  });
});

describe("hiddenCount", () => {
  it("returns 6 for 4 of 10 visible", () => {
    expect(hiddenCount(10, 4)).toBe(6);
  });
  it("never goes negative", () => {
    expect(hiddenCount(3, 3)).toBe(0);
    expect(hiddenCount(0, 2)).toBe(0);
  });
});
