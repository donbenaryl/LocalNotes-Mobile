import { shouldRetryEmptyFeed } from "@/utils/emptyFeedRetry";

const base = {
  isLoading: false,
  isRefetching: false,
  isEmpty: true,
  hasUserFilters: false,
  feedKey: "picks|auto|36.1,-115.1",
  retriedKey: null,
};

describe("shouldRetryEmptyFeed", () => {
  it("retries an empty default feed that has not been retried", () => {
    expect(shouldRetryEmptyFeed(base)).toBe(true);
  });

  it("does not retry the same feed twice", () => {
    expect(shouldRetryEmptyFeed({ ...base, retriedKey: base.feedKey })).toBe(false);
  });

  it("retries again when the feed key changes", () => {
    expect(shouldRetryEmptyFeed({ ...base, retriedKey: "picks|all|none" })).toBe(true);
  });

  it("does not retry while loading or refetching", () => {
    expect(shouldRetryEmptyFeed({ ...base, isLoading: true })).toBe(false);
    expect(shouldRetryEmptyFeed({ ...base, isRefetching: true })).toBe(false);
  });

  it("does not retry when the feed has content", () => {
    expect(shouldRetryEmptyFeed({ ...base, isEmpty: false })).toBe(false);
  });

  it("does not retry when the user narrowed the feed", () => {
    expect(shouldRetryEmptyFeed({ ...base, hasUserFilters: true })).toBe(false);
  });
});
