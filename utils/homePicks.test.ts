import {
  excludeById,
  getHomeSkeletonVariant,
  sortPicksWithImagesFirst,
} from "@/utils/homePicks";
import type { ListItemPublic } from "@/http/list-api/types";

function makePick(id: string, withImage: boolean): ListItemPublic {
  return {
    id,
    images: withImage ? [{ id: `${id}-img`, url: "https://example.com/a.jpg" }] : [],
  } as unknown as ListItemPublic;
}

describe("sortPicksWithImagesFirst", () => {
  const picks = [makePick("a", false), makePick("b", true), makePick("c", false)];

  it("puts picks with images first, keeping original order otherwise", () => {
    expect(sortPicksWithImagesFirst(picks).map((p) => p.id)).toEqual(["b", "a", "c"]);
  });

  it("keeps the pinned pick first even without an image", () => {
    expect(sortPicksWithImagesFirst(picks, "c").map((p) => p.id)).toEqual(["c", "b", "a"]);
  });

  it("ignores a pinned id that is not in the list", () => {
    expect(sortPicksWithImagesFirst(picks, "zzz").map((p) => p.id)).toEqual(["b", "a", "c"]);
  });
});

describe("getHomeSkeletonVariant", () => {
  it("uses the picks grid skeleton for picks", () => {
    expect(getHomeSkeletonVariant("picks")).toBe("picks");
  });

  it("uses the grid skeleton for collections", () => {
    expect(getHomeSkeletonVariant("collections")).toBe("picks");
  });

  it("uses the list skeleton for lists and businesses", () => {
    expect(getHomeSkeletonVariant("lists")).toBe("lists");
    expect(getHomeSkeletonVariant("businesses")).toBe("lists");
  });
});

describe("excludeById", () => {
  const picks = [makePick("a", false), makePick("b", false)];

  it("drops the item with the given id", () => {
    expect(excludeById(picks, "a").map((p) => p.id)).toEqual(["b"]);
  });

  it("returns the same array when there is nothing to exclude", () => {
    expect(excludeById(picks, null)).toBe(picks);
    expect(excludeById(picks, undefined)).toBe(picks);
  });

  it("keeps remaining items in the same order and identity", () => {
    expect(excludeById(picks, "zzz")).toEqual(picks);
    expect(excludeById(picks, "a")[0]).toBe(picks[1]);
  });
});
