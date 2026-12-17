import { QueryClient } from "@tanstack/react-query";
import { collectionKeys, invalidateCollectionCaches } from "./collectionQueryKeys";

describe("collectionKeys", () => {
  it("nests every key under the collections root", () => {
    const keys = [
      collectionKeys.mine("root"), collectionKeys.detail("c"), collectionKeys.items("c"),
      collectionKeys.membership("pick", "p"), collectionKeys.profile("u"),
      collectionKeys.discover("[]"), collectionKeys.saved(),
    ];
    for (const key of keys) expect(key[0]).toBe("collections");
  });

  it("invalidates all collection queries but not others", async () => {
    const qc = new QueryClient();
    qc.setQueryData(collectionKeys.items("c"), 1);
    qc.setQueryData(collectionKeys.membership("list", "l"), 1);
    qc.setQueryData(["profile-lists"], 1);
    await invalidateCollectionCaches(qc);
    expect(qc.getQueryState(collectionKeys.items("c"))?.isInvalidated).toBe(true);
    expect(qc.getQueryState(collectionKeys.membership("list", "l"))?.isInvalidated).toBe(true);
    expect(qc.getQueryState(["profile-lists"])?.isInvalidated).toBe(false);
  });
});
