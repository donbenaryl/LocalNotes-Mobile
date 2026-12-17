import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import collectionService from "@/http/collection-api/collection.service";
import { collectionKeys } from "@/utils/collectionQueryKeys";
import { toCollectionPage } from "@/utils/collectionPage";
import { dedupeById } from "@/utils/dedupeById";

/** Other users' collections the viewer saved or liked (Saved > Collections). */
export function useSavedCollections({ enabled = true }: { enabled?: boolean } = {}) {
  const query = useInfiniteQuery({
    queryKey: collectionKeys.saved(),
    queryFn: ({ pageParam }) =>
      toCollectionPage(collectionService.fetchSavedCollections({ page: pageParam })),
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
