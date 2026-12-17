import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import collectionService from "@/http/collection-api/collection.service";
import { collectionKeys } from "@/utils/collectionQueryKeys";
import { toCollectionPage } from "@/utils/collectionPage";
import { dedupeById } from "@/utils/dedupeById";

/** Child collections of a collection, filtered by each child's own privacy (works for viewers). */
export function useCollectionChildren(collectionId: string | undefined) {
  const enabled = Boolean(collectionId);
  const query = useInfiniteQuery({
    queryKey: collectionKeys.children(collectionId ?? ""),
    queryFn: ({ pageParam }) =>
      toCollectionPage(collectionService.fetchChildren(collectionId ?? "", { page: pageParam })),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.next ?? undefined,
    enabled,
  });

  const children = useMemo(
    () => dedupeById(query.data?.pages.flatMap((page) => page.items) ?? []),
    [query.data],
  );

  return {
    children,
    isPending: enabled && query.isPending,
    isError: query.isError,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage ?? false,
    isFetchingNextPage: query.isFetchingNextPage,
  };
}
