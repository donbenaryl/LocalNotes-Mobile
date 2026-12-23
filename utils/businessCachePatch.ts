import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { BusinessItemDAO } from "@/http/business-api/types";

export type BusinessSavePatch = Pick<BusinessItemDAO, "is_saved" | "save_count">;

export interface BusinessPage {
  businesses: BusinessItemDAO[];
  next: number | null;
}

export function nextBusinessSaveState(
  isSaved: boolean,
  saveCount: number,
): { isSaved: boolean; saveCount: number } {
  return isSaved
    ? { isSaved: false, saveCount: Math.max(0, saveCount - 1) }
    : { isSaved: true, saveCount: saveCount + 1 };
}

export function applyBusinessPatch(
  items: BusinessItemDAO[] | undefined,
  businessId: string,
  patch: Partial<BusinessItemDAO>,
): BusinessItemDAO[] | undefined {
  if (!items) return items;
  return items.map((item) => (item.id === businessId ? { ...item, ...patch } : item));
}

export function applyBusinessPatchToPages(
  data: InfiniteData<BusinessPage> | undefined,
  businessId: string,
  patch: Partial<BusinessItemDAO>,
): InfiniteData<BusinessPage> | undefined {
  if (!data) return data;
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      businesses: applyBusinessPatch(page.businesses, businessId, patch) ?? page.businesses,
    })),
  };
}

const BUSINESS_FEED_KEYS = ["home-businesses", "saved-businesses", "business-search"];

export function patchBusinessSaveCaches(
  queryClient: QueryClient,
  businessId: string,
  patch: BusinessSavePatch,
) {
  for (const key of BUSINESS_FEED_KEYS) {
    queryClient.setQueriesData<InfiniteData<BusinessPage>>({ queryKey: [key] }, (prev) =>
      applyBusinessPatchToPages(prev, businessId, patch),
    );
  }
  queryClient.setQueryData<BusinessItemDAO | null>(["business", businessId], (prev) =>
    prev ? { ...prev, ...patch } : prev,
  );
}

/** Keeps follow state in step across the search tabs, which each render their own cards. */
export function patchBusinessSearchFollow(
  queryClient: QueryClient,
  businessId: string,
  isFollowed: boolean,
) {
  queryClient.setQueriesData<InfiniteData<BusinessPage>>(
    { queryKey: ["business-search"] },
    (prev) => applyBusinessPatchToPages(prev, businessId, { is_followed: isFollowed }),
  );
}
