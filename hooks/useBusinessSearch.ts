import { useCallback, useEffect, useMemo } from "react";
import {
  keepPreviousData,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import businessService from "@/http/business-api/business.service";
import type { searchBusinessDTO } from "@/http/business-api/types";
import { useSearchStore } from "@/stores/useSearchStore";
import { useSearchChromeStore } from "@/stores/useSearchChromeStore";
import { useEffectiveSearchLocation } from "@/hooks/useEffectiveSearchLocation";
import {
  FEED_MAX_POOL,
  FEED_PAGE_SIZE_LISTS,
} from "@/constants/feedPagination";
import { FEED_STALE_TIME_MS } from "@/constants/queryCache";
import {
  type BusinessPage,
  patchBusinessSearchFollow,
} from "@/utils/businessCachePatch";
import { buildBusinessSearchParams } from "@/utils/businessSearchParams";
import { dedupeById } from "@/utils/dedupeById";
import { resolveResultCount } from "@/utils/resolveResultCount";

type BusinessSearchPage = BusinessPage & { total: number };

async function fetchBusinessSearch(
  params: searchBusinessDTO,
): Promise<BusinessSearchPage> {
  const response = await businessService.searchBusiness(params);
  if (response.error) {
    throw new Error(response.error.message);
  }
  const businesses = response.data?.data ?? [];
  return {
    businesses,
    next: response.data?.pagination?.next ?? null,
    total: response.data?.pagination?.total ?? businesses.length,
  };
}

/** Backs the Businesses search tab via GET /businesses/. */
export function useBusinessSearch() {
  const committedQuery = useSearchStore((s) => s.committedQuery);
  const distanceMiles = useSearchStore((s) => s.distanceMiles);
  const coordinates = useEffectiveSearchLocation();
  const setResultCount = useSearchChromeStore((s) => s.setResultCount);
  const queryClient = useQueryClient();

  const params = useMemo(
    () =>
      buildBusinessSearchParams(committedQuery, coordinates, distanceMiles),
    [committedQuery, coordinates, distanceMiles],
  );

  const businessQuery = useInfiniteQuery({
    queryKey: [
      "business-search",
      params.query ?? "",
      params.latitude ?? null,
      params.longitude ?? null,
      params.radiusKm ?? null,
    ],
    queryFn: ({ pageParam }) =>
      fetchBusinessSearch({
        ...params,
        page: pageParam,
        pageSize: FEED_PAGE_SIZE_LISTS,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      if (allPages.length * FEED_PAGE_SIZE_LISTS >= FEED_MAX_POOL) {
        return undefined;
      }
      return lastPage.next ?? undefined;
    },
    staleTime: FEED_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });

  const businesses = useMemo(
    () =>
      dedupeById(
        businessQuery.data?.pages.flatMap((page) => page.businesses) ?? [],
      ),
    [businessQuery.data],
  );

  const totalCount = resolveResultCount(
    businessQuery.data?.pages[0]?.total,
    businesses.length,
    businessQuery.data?.pages.reduce(
      (sum, page) => sum + page.businesses.length,
      0,
    ) ?? 0,
  );

  useEffect(() => {
    setResultCount("businesses", totalCount);
  }, [totalCount, setResultCount]);

  const setFollowed = useCallback(
    (businessId: string, isFollowed: boolean) => {
      patchBusinessSearchFollow(queryClient, businessId, isFollowed);
    },
    [queryClient],
  );

  return {
    businesses,
    totalCount,
    setFollowed,
    isLoading: businessQuery.isFetching && businesses.length > 0,
    /** True while any non-pagination request is in flight, even with no data yet. */
    isFetching: businessQuery.isFetching && !businessQuery.isFetchingNextPage,
    isPending:
      businessQuery.isPending ||
      (businessQuery.isFetching && businessQuery.data === undefined),
    isRefetching:
      businessQuery.isRefetching && !businessQuery.isFetchingNextPage,
    error: businessQuery.error?.message ?? null,
    refetch: businessQuery.refetch,
    fetchNextPage: businessQuery.fetchNextPage,
    hasNextPage: businessQuery.hasNextPage ?? false,
    isFetchingNextPage: businessQuery.isFetchingNextPage,
  };
}
