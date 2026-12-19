import { chunk, splitColumns } from "./masonry";

describe("splitColumns", () => {
  it("returns two empty columns for empty input", () => {
    expect(splitColumns([])).toEqual([[], []]);
  });

  it("puts a single item in the left column", () => {
    expect(splitColumns([1])).toEqual([[1], []]);
  });

  it("gives the left column the extra item for odd counts", () => {
    expect(splitColumns([1, 2, 3])).toEqual([[1, 3], [2]]);
  });

  it("splits even counts evenly and preserves order", () => {
    expect(splitColumns([1, 2, 3, 4, 5, 6])).toEqual([
      [1, 3, 5],
      [2, 4, 6],
    ]);
  });
});

describe("chunk", () => {
  it("returns no chunks for empty input", () => {
    expect(chunk([], 3)).toEqual([]);
  });

  it("splits evenly", () => {
    expect(chunk([1, 2, 3, 4, 5, 6], 3)).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);
  });

  it("leaves a shorter final chunk", () => {
    expect(chunk([1, 2, 3, 4], 3)).toEqual([[1, 2, 3], [4]]);
  });

  it("keeps earlier chunk boundaries stable when items append", () => {
    const before = chunk([1, 2, 3, 4, 5, 6], 3);
    const after = chunk([1, 2, 3, 4, 5, 6, 7], 3);
    expect(after.slice(0, 2)).toEqual(before);
  });
});
