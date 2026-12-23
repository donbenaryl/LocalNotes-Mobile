import { type InfiniteData, QueryClient } from "@tanstack/react-query";
import type { BusinessItemDAO } from "@/http/business-api/types";
import {
  applyBusinessPatch,
  applyBusinessPatchToPages,
  nextBusinessSaveState,
  patchBusinessSaveCaches,
  patchBusinessSearchFollow,
} from "./businessCachePatch";

const biz = (id: string, save_count = 0): BusinessItemDAO =>
  ({ id, save_count, is_saved: false }) as BusinessItemDAO;

describe("nextBusinessSaveState", () => {
  it("increments when saving", () => {
    expect(nextBusinessSaveState(false, 2)).toEqual({ isSaved: true, saveCount: 3 });
  });
  it("decrements and floors at zero when unsaving", () => {
    expect(nextBusinessSaveState(true, 1)).toEqual({ isSaved: false, saveCount: 0 });
    expect(nextBusinessSaveState(true, 0)).toEqual({ isSaved: false, saveCount: 0 });
  });
});

describe("applyBusinessPatch", () => {
  it("patches only the matching business", () => {
    const result = applyBusinessPatch([biz("a"), biz("b")], "a", {
      is_saved: true,
      save_count: 4,
    });
    expect(result?.[0]).toMatchObject({ is_saved: true, save_count: 4 });
    expect(result?.[1]).toMatchObject({ is_saved: false, save_count: 0 });
  });

  it("passes undefined through", () => {
    expect(applyBusinessPatch(undefined, "a", { save_count: 1 })).toBeUndefined();
  });
});

describe("applyBusinessPatchToPages", () => {
  it("patches across pages and keeps other fields", () => {
    const data: InfiniteData<{ businesses: BusinessItemDAO[]; next: number | null }> = {
      pages: [
        { businesses: [biz("a")], next: 2 },
        { businesses: [biz("b")], next: null },
      ],
      pageParams: [1, 2],
    };
    const result = applyBusinessPatchToPages(data, "b", { is_saved: true, save_count: 1 });
    expect(result?.pages[0].businesses[0].is_saved).toBe(false);
    expect(result?.pages[1].businesses[0]).toMatchObject({ is_saved: true, save_count: 1 });
    expect(result?.pages[0].next).toBe(2);
    expect(result?.pageParams).toEqual([1, 2]);
  });

  it("passes undefined through", () => {
    expect(applyBusinessPatchToPages(undefined, "a", { save_count: 1 })).toBeUndefined();
  });
});

describe("patchBusinessSearchFollow", () => {
  it("updates follow state in cached business search pages", () => {
    const queryClient = new QueryClient();
    const key = ["business-search", "coffee"];
    queryClient.setQueryData(key, {
      pages: [{ businesses: [biz("a")], next: null }],
      pageParams: [1],
    });

    patchBusinessSearchFollow(queryClient, "a", true);

    const data =
      queryClient.getQueryData<InfiniteData<{ businesses: BusinessItemDAO[] }>>(key);
    expect(data?.pages[0].businesses[0].is_followed).toBe(true);
    queryClient.clear();
  });
});

describe("patchBusinessSaveCaches", () => {
  it("updates save state in cached business search pages", () => {
    const queryClient = new QueryClient();
    const key = ["business-search", "coffee"];
    queryClient.setQueryData(key, {
      pages: [{ businesses: [biz("a")], next: null }],
      pageParams: [1],
    });

    patchBusinessSaveCaches(queryClient, "a", { is_saved: true, save_count: 1 });

    const data =
      queryClient.getQueryData<InfiniteData<{ businesses: BusinessItemDAO[] }>>(key);
    expect(data?.pages[0].businesses[0]).toMatchObject({ is_saved: true, save_count: 1 });
    queryClient.clear();
  });
});
