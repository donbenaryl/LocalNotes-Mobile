import { QueryClient } from "@tanstack/react-query";
import { collectionKeys, invalidateCollectionCaches } from "./collectionQueryKeys";

describe("collectionKeys", () => {
  it("nests every key under the collections root", () => {
    const keys = [
      collectionKeys.mine("root"), collectionKeys.detail("c"), collectionKeys.items("c"),
      collectionKeys.membership("pick", "p"), collectionKeys.profile("u"),
      collectionKeys.discover("[]"), collectionKeys.saved(), collectionKeys.search("q", null),
    ];
    for (const key of keys) expect(key[0]).toBe("collections");
  });

  it("keys membership per parent level under the membership root", () => {
    expect(collectionKeys.membership("pick", "p")).toEqual(
      ["collections", "membership", "pick", "p", "root"],
    );
    expect(collectionKeys.membership("pick", "p", "c1").slice(0, 2)).toEqual(
      collectionKeys.membershipRoot(),
    );
  });

  it("invalidates all collection queries but not others", async () => {
    const qc = new QueryClient();
    // Inactive queries are refetched too (refetchType "all"), so they need a queryFn.
    qc.setQueryDefaults(collectionKeys.all, { queryFn: async () => 2 });
    qc.setQueryData(collectionKeys.items("c"), 1);
    qc.setQueryData(collectionKeys.membership("list", "l"), 1);
    qc.setQueryData(["profile-lists"], 1);
    await invalidateCollectionCaches(qc);
    expect(qc.getQueryData(collectionKeys.items("c"))).toBe(2);
    expect(qc.getQueryData(collectionKeys.membership("list", "l"))).toBe(2);
    expect(qc.getQueryState(["profile-lists"])?.isInvalidated).toBe(false);
  });
});
