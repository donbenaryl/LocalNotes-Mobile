import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import collectionService from "@/http/collection-api/collection.service";
import { collectionKeys } from "@/utils/collectionQueryKeys";
import { toCollectionPage } from "@/utils/collectionPage";
import { dedupeById } from "@/utils/dedupeById";

export function useCollectionItems(collectionId: string | undefined, enabled = true) {
  const active = enabled && Boolean(collectionId);
  const query = useInfiniteQuery({
    queryKey: collectionKeys.items(collectionId ?? ""),
    queryFn: ({ pageParam }) =>
      toCollectionPage(collectionService.fetchItems(collectionId ?? "", { page: pageParam })),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.next ?? undefined,
    enabled: active,
  });

  // `id` is the CollectionItem row id, unique per row.
  const items = useMemo(
    () => dedupeById(query.data?.pages.flatMap((page) => page.items) ?? []),
    [query.data],
  );

  return {
    items,
    isPending: active && query.isPending,
    isError: query.isError,
    isRefetching: query.isRefetching && !query.isFetchingNextPage,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage ?? false,
    isFetchingNextPage: query.isFetchingNextPage,
  };
}
