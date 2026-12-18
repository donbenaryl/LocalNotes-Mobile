import { getSearchLoadingState } from "./searchLoadingState";

describe("getSearchLoadingState", () => {
  it("is initial when nothing is shown and the query is pending", () => {
    expect(
      getSearchLoadingState({ hasResults: false, isPending: true, isFetching: true }),
    ).toBe("initial");
  });

  it("is idle when nothing is shown and nothing is pending (empty result)", () => {
    expect(
      getSearchLoadingState({ hasResults: false, isPending: false, isFetching: false }),
    ).toBe("idle");
  });

  it("is refreshing when results are shown while fetching", () => {
    expect(
      getSearchLoadingState({ hasResults: true, isPending: false, isFetching: true }),
    ).toBe("refreshing");
  });

  it("prefers refreshing over initial when results exist but a hook is still pending", () => {
    expect(
      getSearchLoadingState({ hasResults: true, isPending: true, isFetching: true }),
    ).toBe("refreshing");
  });

  it("is idle when results are shown and nothing is fetching", () => {
    expect(
      getSearchLoadingState({ hasResults: true, isPending: false, isFetching: false }),
    ).toBe("idle");
  });

  it("is initial while clearing, even with results on screen and nothing fetching yet", () => {
    expect(
      getSearchLoadingState({
        hasResults: true,
        isPending: false,
        isFetching: false,
        isClearing: true,
      }),
    ).toBe("initial");
  });
});
