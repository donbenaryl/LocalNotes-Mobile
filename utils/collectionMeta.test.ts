import { collectionMetaTimestamp } from "./collectionMeta";

const now = new Date("2026-12-18T12:00:00Z");

describe("collectionMetaTimestamp", () => {
  it("shows created when never edited", () => {
    const r = collectionMetaTimestamp("2026-12-16T12:00:00Z", "2026-12-16T12:00:10Z", now);
    expect(r.kind).toBe("created");
    expect(r.when.i18nKey).toBe("home.following.time.daysAgo");
    expect(r.when.params).toEqual({ count: 2 });
  });

  it("shows updated when edited after creation", () => {
    const r = collectionMetaTimestamp("2026-12-01T12:00:00Z", "2026-12-16T12:00:00Z", now);
    expect(r.kind).toBe("updated");
    expect(r.when.params).toEqual({ count: 2 });
  });

  it("falls back to created for invalid dates", () => {
    expect(collectionMetaTimestamp("x", "y", now).kind).toBe("created");
  });
});
