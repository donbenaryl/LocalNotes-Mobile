import { toCollectionPage, unwrapCollectionResult } from "./collectionPage";

const ok = <T,>(data: T, next?: number) =>
  Promise.resolve({ data: { data, message: "", pagination: next ? { total: 1, next, page: 1 } : undefined }, error: null });
const fail = () => Promise.resolve({ data: null, error: { message: "boom", statusCode: 400 } });

describe("toCollectionPage", () => {
  it("returns items and next page", async () => {
    expect(await toCollectionPage(ok([{ id: "a" }], 2))).toEqual({ items: [{ id: "a" }], next: 2 });
  });
  it("defaults to empty with no next", async () => {
    expect(await toCollectionPage(ok([]))).toEqual({ items: [], next: null });
  });
  it("throws the API message on error", async () => {
    await expect(toCollectionPage(fail())).rejects.toThrow("boom");
  });
});

describe("unwrapCollectionResult", () => {
  it("returns data", async () => {
    expect(await unwrapCollectionResult(ok({ id: "x" }), "fb")).toEqual({ id: "x" });
  });
  it("uses the fallback when the body is empty", async () => {
    await expect(unwrapCollectionResult(Promise.resolve({ data: null, error: null }), "fb")).rejects.toThrow("fb");
  });
  it("prefers the API error message", async () => {
    await expect(unwrapCollectionResult(fail(), "fb")).rejects.toThrow("boom");
  });
});
