import { resolveResultCount } from "./resolveResultCount";

describe("resolveResultCount", () => {
  it("falls back to the unique count when the server gave no total", () => {
    expect(resolveResultCount(undefined, 3, 3)).toBe(3);
  });

  it("uses the unique count when every reported row was fetched (duplicates collapsed)", () => {
    expect(resolveResultCount(2, 1, 2)).toBe(1);
  });

  it("keeps the server total while more rows remain", () => {
    expect(resolveResultCount(50, 20, 20)).toBe(50);
  });

  it("matches the total when there are no duplicates", () => {
    expect(resolveResultCount(4, 4, 4)).toBe(4);
  });
});
