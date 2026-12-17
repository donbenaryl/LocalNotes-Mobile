import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import collectionService from "@/http/collection-api/collection.service";
import type { CollectionItemType } from "@/http/collection-api/types";
import { collectionKeys } from "@/utils/collectionQueryKeys";
import { toCollectionPage } from "@/utils/collectionPage";
import { dedupeById } from "@/utils/dedupeById";

/** All of my collections, each flagged with whether it already holds this item (sheet state). */
export function useCollectionMembership(
  itemType: CollectionItemType | undefined,
  itemId: string | undefined,
  enabled = true,
) {
  const active = enabled && Boolean(itemType) && Boolean(itemId);
  const query = useInfiniteQuery({
    queryKey: collectionKeys.membership(itemType ?? "pick", itemId ?? ""),
    queryFn: ({ pageParam }) =>
      toCollectionPage(
        collectionService.fetchMembership(itemType ?? "pick", itemId ?? "", { page: pageParam }),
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
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage ?? false,
    isFetchingNextPage: query.isFetchingNextPage,
  };
}
