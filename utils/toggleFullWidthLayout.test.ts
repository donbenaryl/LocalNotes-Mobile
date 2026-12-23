import { distributeFullWidthToggleSizes } from "./toggleFullWidthLayout";

const GAP = 2;
const PADDING = 4;

describe("distributeFullWidthToggleSizes", () => {
  it("gives every segment the same width when all labels fit an equal share", () => {
    // inner 400 - padding 8 - gaps 6 = 386 available; 386 / 4 = 96.5
    expect(
      distributeFullWidthToggleSizes(400, [40, 50, 60, 70], GAP, PADDING),
    ).toEqual([96.5, 96.5, 96.5, 96.5]);
  });

  it("lets one long label keep its width and splits the rest equally", () => {
    // available 386; equal share 96.5; 200 is too long
    // remaining 186 / 3 = 62
    expect(
      distributeFullWidthToggleSizes(400, [40, 50, 60, 200], GAP, PADDING),
    ).toEqual([62, 62, 62, 200]);
  });

  it("locks every label that cannot fit the current equal share", () => {
    // available 386; equal 96.5; 150 and 140 overflow
    // remaining 96 / 2 = 48; 50 is still too wide, so it stays 50
    // leftover 46 goes to the last short label
    expect(
      distributeFullWidthToggleSizes(400, [40, 50, 150, 140], GAP, PADDING),
    ).toEqual([46, 50, 150, 140]);
  });

  it("keeps intrinsic widths when even those overflow the track", () => {
    expect(
      distributeFullWidthToggleSizes(200, [80, 80, 80, 80], GAP, PADDING),
    ).toEqual([80, 80, 80, 80]);
  });

  it("returns an empty list when there are no segments", () => {
    expect(distributeFullWidthToggleSizes(400, [], GAP, PADDING)).toEqual([]);
  });
});
