import { discoverFilterKey } from "./useDiscoverCollections";

describe("discoverFilterKey", () => {
  it("ignores empty values and key order", () => {
    expect(discoverFilterKey({ query: "a", city: "" })).toBe(discoverFilterKey({ city: undefined, query: "a" }));
  });
  it("differs when filters differ", () => {
    expect(discoverFilterKey({ query: "a" })).not.toBe(discoverFilterKey({ query: "b" }));
  });
  it("differs when include_own differs", () => {
    expect(discoverFilterKey({ include_own: true })).not.toBe(discoverFilterKey({}));
  });
});
