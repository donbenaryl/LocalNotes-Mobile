import { useEffect, useMemo } from "react";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import collectionService from "@/http/collection-api/collection.service";
import type {
  CollectionDAO,
  DiscoverCollectionsQuery,
} from "@/http/collection-api/types";
import { useSearchStore } from "@/stores/useSearchStore";
import { useSearchChromeStore } from "@/stores/useSearchChromeStore";
import { useEffectiveSearchLocation } from "@/hooks/useEffectiveSearchLocation";
import { FEED_STALE_TIME_MS } from "@/constants/queryCache";
import { collectionKeys } from "@/utils/collectionQueryKeys";
import { buildCollectionDiscoverFilters } from "@/utils/collectionDiscoverFilters";
import { dedupeById } from "@/utils/dedupeById";
import { resolveResultCount } from "@/utils/resolveResultCount";
import { distanceMilesToRadiusKm } from "@/utils/searchAdvancedFilters";

type CollectionSearchPage = {
  items: CollectionDAO[];
  next: number | null;
  total: number;
};

async function fetchCollectionSearch(
  params: DiscoverCollectionsQuery,
): Promise<CollectionSearchPage> {
  const response = await collectionService.fetchDiscoverCollections(params);
  if (response.error) {
    throw new Error(response.error.message);
  }
  const items = response.data?.data ?? [];
  return {
    items,
    next: response.data?.pagination?.next ?? null,
    total: response.data?.pagination?.total ?? items.length,
  };
}

/** Backs the Collections search tab via GET /collections/discover/ (relevance-ranked when `query` is set). */
export function useCollectionSearch() {
  const committedQuery = useSearchStore((s) => s.committedQuery);
  const distanceMiles = useSearchStore((s) => s.distanceMiles);
  const coordinates = useEffectiveSearchLocation();
  const setResultCount = useSearchChromeStore((s) => s.setResultCount);

  const filters = useMemo(
    () =>
      buildCollectionDiscoverFilters(
        coordinates
          ? {
              latitude: coordinates.latitude,
              longitude: coordinates.longitude,
              radiusKm: distanceMilesToRadiusKm(distanceMiles),
            }
          : null,
        committedQuery,
      ),
    [committedQuery, coordinates, distanceMiles],
  );

  const collectionsQuery = useInfiniteQuery({
    queryKey: collectionKeys.search(
      filters.query ?? "",
      filters.latitude ?? null,
      filters.longitude ?? null,
      filters.radius_km ?? null,
    ),
    queryFn: ({ pageParam }) =>
      fetchCollectionSearch({ ...filters, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.next ?? undefined,
    staleTime: FEED_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });

  const collections = useMemo(
    () =>
      dedupeById(
        collectionsQuery.data?.pages.flatMap((page) => page.items) ?? [],
      ),
    [collectionsQuery.data],
  );

  const totalCount = resolveResultCount(
    collectionsQuery.data?.pages[0]?.total,
    collections.length,
    collectionsQuery.data?.pages.reduce((sum, page) => sum + page.items.length, 0) ?? 0,
  );

  useEffect(() => {
    setResultCount("collections", totalCount);
  }, [totalCount, setResultCount]);

  return {
    collections,
    totalCount,
    isLoading: collectionsQuery.isFetching && collections.length > 0,
    /** True while any non-pagination request is in flight, even with no data yet. */
    isFetching: collectionsQuery.isFetching && !collectionsQuery.isFetchingNextPage,
    isPending:
      collectionsQuery.isPending ||
      (collectionsQuery.isFetching && collectionsQuery.data === undefined),
    isRefetching:
      collectionsQuery.isRefetching && !collectionsQuery.isFetchingNextPage,
    error: collectionsQuery.error?.message ?? null,
    refetch: collectionsQuery.refetch,
    fetchNextPage: collectionsQuery.fetchNextPage,
    hasNextPage: collectionsQuery.hasNextPage ?? false,
    isFetchingNextPage: collectionsQuery.isFetchingNextPage,
  };
}
