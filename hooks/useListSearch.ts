import { useEffect, useMemo } from "react";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import listService from "@/http/list-api/list.service";
import type { ListItemDAO, serchDTO } from "@/http/list-api/types";
import { useSearchStore } from "@/stores/useSearchStore";
import { useSearchChromeStore } from "@/stores/useSearchChromeStore";
import { useEffectiveSearchLocation } from "@/hooks/useEffectiveSearchLocation";
import {
  FEED_MAX_POOL,
  FEED_PAGE_SIZE_LISTS,
} from "@/constants/feedPagination";
import { FEED_STALE_TIME_MS } from "@/constants/queryCache";
import { personalitySidesFromPriorities } from "@/utils/personalityQuiz";
import { dedupeById } from "@/utils/dedupeById";
import { resolveResultCount } from "@/utils/resolveResultCount";
import {
  distanceMilesToRadiusKm,
  searchSortToApi,
} from "@/utils/searchAdvancedFilters";

type ListSearchPage = {
  items: ListItemDAO[];
  total: number;
};

async function fetchListSearch(params: serchDTO): Promise<ListSearchPage> {
  const response = await listService.searchLists(params);
  if (response.error) {
    throw new Error(response.error.message);
  }
  const items = response.data?.data ?? [];
  return {
    items,
    total: response.data?.pagination?.total ?? items.length,
  };
}

/** Backs the Lists search tab via GET /lists/search (replaces the shared unified-search call). */
export function useListSearch() {
  const committedQuery = useSearchStore((s) => s.committedQuery);
  const matchThreshold = useSearchStore((s) => s.matchThreshold);
  const matchPriorities = useSearchStore((s) => s.matchPriorities);
  const selectedVibes = useSearchStore((s) => s.selectedVibes);
  const distanceMiles = useSearchStore((s) => s.distanceMiles);
  const selectedCategories = useSearchStore((s) => s.selectedCategories);
  const followingOnly = useSearchStore((s) => s.followingOnly);
  const sort = useSearchStore((s) => s.sort);
  const coordinates = useEffectiveSearchLocation();
  const setResultCount = useSearchChromeStore((s) => s.setResultCount);

  const filterParams = useMemo((): Omit<serchDTO, "limit" | "offset"> => {
    const p: Omit<serchDTO, "limit" | "offset"> = { query: committedQuery };
    if (matchThreshold !== null) p.matchMin = matchThreshold;
    if (selectedVibes.length > 0) p.vibe = selectedVibes;
    const personalitySides = personalitySidesFromPriorities(matchPriorities);
    if (personalitySides.length > 0) p.personalitySides = personalitySides;
    if (selectedCategories.length > 0) p.categoryIds = selectedCategories;
    if (followingOnly) p.followingOnly = true;
    const { sortBy, sortOrder } = searchSortToApi(sort);
    // Nearest requires coords; otherwise fall back to match.
    if (sortBy === "distance" && !coordinates) {
      p.sortBy = "match";
      p.sortOrder = "desc";
    } else {
      p.sortBy = sortBy;
      p.sortOrder = sortOrder;
    }
    if (coordinates) {
      p.latitude = coordinates.latitude;
      p.longitude = coordinates.longitude;
      p.radiusKm = distanceMilesToRadiusKm(distanceMiles);
    }
    return p;
  }, [
    committedQuery,
    matchThreshold,
    matchPriorities,
    selectedVibes,
    selectedCategories,
    followingOnly,
    sort,
    distanceMiles,
    coordinates,
  ]);

  const queryKey = useMemo(
    () => [
      "list-search",
      filterParams.query ?? "",
      filterParams.matchMin ?? null,
      filterParams.vibe ?? [],
      filterParams.personalitySides ?? [],
      filterParams.categoryIds ?? [],
      filterParams.followingOnly ?? false,
      filterParams.sortBy ?? null,
      filterParams.sortOrder ?? null,
      filterParams.latitude ?? null,
      filterParams.longitude ?? null,
      filterParams.radiusKm ?? null,
    ],
    [filterParams],
  );

  const listQuery = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      fetchListSearch({
        ...filterParams,
        limit: FEED_PAGE_SIZE_LISTS,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      if (lastPage.items.length < FEED_PAGE_SIZE_LISTS) return undefined;
      const nextOffset = lastPageParam + lastPage.items.length;
      if (nextOffset >= FEED_MAX_POOL) return undefined;
      if (nextOffset >= lastPage.total) return undefined;
      return nextOffset;
    },
    staleTime: FEED_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });

  const lists = useMemo(
    () =>
      dedupeById(listQuery.data?.pages.flatMap((page) => page.items) ?? []),
    [listQuery.data],
  );

  const totalCount = resolveResultCount(
    listQuery.data?.pages[0]?.total,
    lists.length,
    listQuery.data?.pages.reduce((sum, page) => sum + page.items.length, 0) ?? 0,
  );

  useEffect(() => {
    setResultCount("lists", totalCount);
  }, [totalCount, setResultCount]);

  return {
    lists,
    totalCount,
    isLoading: listQuery.isFetching && lists.length > 0,
    /** True while any non-pagination request is in flight, even with no data yet. */
    isFetching: listQuery.isFetching && !listQuery.isFetchingNextPage,
    isPending:
      listQuery.isPending ||
      (listQuery.isFetching && listQuery.data === undefined),
    isRefetching: listQuery.isRefetching && !listQuery.isFetchingNextPage,
    error: listQuery.error?.message ?? null,
    refetch: listQuery.refetch,
    fetchNextPage: listQuery.fetchNextPage,
    hasNextPage: listQuery.hasNextPage ?? false,
    isFetchingNextPage: listQuery.isFetchingNextPage,
  };
}
