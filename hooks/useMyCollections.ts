import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import collectionService from "@/http/collection-api/collection.service";
import { collectionKeys, ROOT_PARENT } from "@/utils/collectionQueryKeys";
import { toCollectionPage } from "@/utils/collectionPage";
import { dedupeById } from "@/utils/dedupeById";

interface UseMyCollectionsParams {
  /** Parent collection id, or omit for root collections only (top-level tab). */
  parentId?: string;
  enabled?: boolean;
}

export function useMyCollections({ parentId, enabled = true }: UseMyCollectionsParams = {}) {
  const parent = parentId ?? ROOT_PARENT;
  const query = useInfiniteQuery({
    queryKey: collectionKeys.mine(parent),
    queryFn: ({ pageParam }) =>
      toCollectionPage(collectionService.fetchMyCollections({ parent, page: pageParam })),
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
