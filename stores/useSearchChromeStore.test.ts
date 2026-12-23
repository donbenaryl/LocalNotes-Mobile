import { useSearchChromeStore } from "@/stores/useSearchChromeStore";

describe("useSearchChromeStore result counts", () => {
  afterEach(() => useSearchChromeStore.getState().reset());

  it("tracks the businesses count and clears it on reset", () => {
    useSearchChromeStore.getState().setResultCount("businesses", 4);
    expect(useSearchChromeStore.getState().resultCounts.businesses).toBe(4);

    useSearchChromeStore.getState().reset();
    expect(useSearchChromeStore.getState().resultCounts.businesses).toBe(0);
  });
});
