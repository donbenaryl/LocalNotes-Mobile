import type { CollectionDAO } from "@/http/collection-api/types";
import { mergeCollections } from "./mergeCollections";

const c = (id: string) => ({ id }) as CollectionDAO;

describe("mergeCollections", () => {
  it("puts owned collections first", () => {
    expect(mergeCollections([c("a")], [c("b")]).map((x) => x.id)).toEqual(["a", "b"]);
  });

  it("keeps a collection once when it appears in both lists", () => {
    expect(mergeCollections([c("a")], [c("a"), c("b")]).map((x) => x.id)).toEqual(["a", "b"]);
  });

  it("handles empty inputs", () => {
    expect(mergeCollections([], [])).toEqual([]);
  });
});
