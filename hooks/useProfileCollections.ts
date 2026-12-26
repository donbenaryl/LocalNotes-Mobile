import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import collectionService from "@/http/collection-api/collection.service";
import { collectionKeys } from "@/utils/collectionQueryKeys";
import { toCollectionPage } from "@/utils/collectionPage";
import { buildProfileCollectionsQuery } from "@/utils/collectionDiscoverFilters";
import { dedupeById } from "@/utils/dedupeById";

/** Collections of `userId` that the viewer may see (filtered server-side by each collection's own privacy). */
export function useProfileCollections(userId: string | undefined, enabled = true) {
  const active = enabled && Boolean(userId);
  const query = useInfiniteQuery({
    queryKey: collectionKeys.profile(userId ?? ""),
    queryFn: ({ pageParam }) =>
      toCollectionPage(
        collectionService.fetchProfileCollections(
          userId ?? "",
          buildProfileCollectionsQuery(pageParam),
        ),
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.next ?? undefined,
    enabled: active,
  });

  const collections = useMemo(
    () => dedupeById(query.data?.pages.flatMap((page) => page.items) ?? []),
    [query.data],
  );

  return {
    collections,
    isPending: active && query.isPending,
    isError: query.isError,
    isRefetching: query.isRefetching && !query.isFetchingNextPage,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage ?? false,
    isFetchingNextPage: query.isFetchingNextPage,
  };
}
