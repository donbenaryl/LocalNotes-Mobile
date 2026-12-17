import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import collectionService from "@/http/collection-api/collection.service";
import type { DiscoverCollectionsQuery } from "@/http/collection-api/types";
import { collectionKeys } from "@/utils/collectionQueryKeys";
import { toCollectionPage } from "@/utils/collectionPage";
import { dedupeById } from "@/utils/dedupeById";

type DiscoverFilters = Omit<DiscoverCollectionsQuery, "page">;

/** Stable key part: drops empty filters so equal filters share a cache entry. */
export function discoverFilterKey(filters: DiscoverFilters): string {
  const entries = Object.entries(filters)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(entries);
}

/** Public collections only (backend-enforced), with search + location filters. */
export function useDiscoverCollections(filters: DiscoverFilters = {}, enabled = true) {
  const query = useInfiniteQuery({
    queryKey: collectionKeys.discover(discoverFilterKey(filters)),
    queryFn: ({ pageParam }) =>
      toCollectionPage(collectionService.fetchDiscoverCollections({ ...filters, page: pageParam })),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.next ?? undefined,
    enabled,
  });

  const collections = useMemo(
    () => dedupeById(query.data?.pages.flatMap((page) => page.items) ?? []),
    [query.data],
  );

  return {
    collections,
    isPending: enabled && query.isPending,
    isError: query.isError,
    isRefetching: query.isRefetching && !query.isFetchingNextPage,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage ?? false,
    isFetchingNextPage: query.isFetchingNextPage,
  };
}
