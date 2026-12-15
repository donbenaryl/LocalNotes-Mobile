import type { ListItemPublic } from "@/http/list-api/types";
import { applyPickPatch, nextSaveState } from "./pickCachePatch";

const pick = (id: string, saves = 0): ListItemPublic =>
  ({ id, saves, is_favorite: false }) as ListItemPublic;

describe("applyPickPatch", () => {
  it("patches only the matching pick", () => {
    const result = applyPickPatch([pick("a"), pick("b")], "a", {
      is_favorite: true,
      saves: 3,
    });
    expect(result?.[0]).toMatchObject({ is_favorite: true, saves: 3 });
    expect(result?.[1]).toMatchObject({ is_favorite: false, saves: 0 });
  });

  it("passes undefined through", () => {
    expect(applyPickPatch(undefined, "a", { saves: 1 })).toBeUndefined();
  });
});

describe("nextSaveState", () => {
  it("increments when saving", () => {
    expect(nextSaveState(false, 2)).toEqual({ isSaved: true, saves: 3 });
  });
  it("decrements and floors at zero when unsaving", () => {
    expect(nextSaveState(true, 1)).toEqual({ isSaved: false, saves: 0 });
    expect(nextSaveState(true, 0)).toEqual({ isSaved: false, saves: 0 });
  });
});
