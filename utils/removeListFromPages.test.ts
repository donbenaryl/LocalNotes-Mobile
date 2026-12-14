import type { ListItemDAO } from "@/http/list-api/types";
import {
  removeListFromArray,
  removeListFromPages,
} from "@/utils/removeListFromPages";

const makeList = (id: string) => ({ id }) as unknown as ListItemDAO;

describe("removeListFromPages", () => {
  it("removes the list from every page and keeps page params", () => {
    const data = {
      pages: [[makeList("a"), makeList("b")], [makeList("c"), makeList("a")]],
      pageParams: [0, 2],
    };

    const result = removeListFromPages(data, "a");

    expect(result?.pages.map((p) => p.map((l) => l.id))).toEqual([["b"], ["c"]]);
    expect(result?.pageParams).toEqual([0, 2]);
  });

  it("leaves data unchanged when the id is absent", () => {
    const data = { pages: [[makeList("a")]], pageParams: [0] };
    expect(removeListFromPages(data, "zzz")?.pages[0]).toHaveLength(1);
  });

  it("passes undefined through", () => {
    expect(removeListFromPages(undefined, "a")).toBeUndefined();
  });
});

describe("removeListFromArray", () => {
  it("removes the list from a flat array", () => {
    const result = removeListFromArray([makeList("a"), makeList("b")], "a");
    expect(result?.map((l) => l.id)).toEqual(["b"]);
  });

  it("passes undefined through", () => {
    expect(removeListFromArray(undefined, "a")).toBeUndefined();
  });
});
