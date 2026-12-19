import { useCallback } from "react";
import { useCollectionDetail } from "@/hooks/useCollectionDetail";
import { useCollectionChildren } from "@/hooks/useCollectionChildren";
import { useCollectionItems } from "@/hooks/useCollectionItems";

/** Everything a collection detail view needs: detail, members, sub-collections, refresh and paging. */
export function useCollectionDetailModel(collectionId: string) {
  const detail = useCollectionDetail(collectionId);
  const itemsQuery = useCollectionItems(collectionId);
  const childrenQuery = useCollectionChildren(collectionId);

  const { refetch: refetchDetail } = detail;
  const { refetch: refetchItems } = itemsQuery;
  const { refetch: refetchChildren } = childrenQuery;
  const refresh = useCallback(() => {
    void refetchDetail();
    void refetchItems();
    void refetchChildren();
  }, [refetchDetail, refetchItems, refetchChildren]);

  const { hasNextPage: hasMoreItems, isFetchingNextPage: fetchingItems, fetchNextPage: fetchItems } =
    itemsQuery;
  const {
    hasNextPage: hasMoreChildren,
    isFetchingNextPage: fetchingChildren,
    fetchNextPage: fetchChildren,
  } = childrenQuery;
  const loadMore = useCallback(() => {
    if (hasMoreItems && !fetchingItems) void fetchItems();
    if (hasMoreChildren && !fetchingChildren) void fetchChildren();
  }, [hasMoreItems, fetchingItems, fetchItems, hasMoreChildren, fetchingChildren, fetchChildren]);

  return {
    detail,
    collection: detail.data,
    items: itemsQuery.items,
    itemsPending: itemsQuery.isPending,
    itemsError: itemsQuery.isError,
    children: childrenQuery.children,
    childrenPending: childrenQuery.isPending,
    isRefetching: itemsQuery.isRefetching,
    hasMore: hasMoreItems || hasMoreChildren,
    isLoadingMore: fetchingItems || fetchingChildren,
    refresh,
    loadMore,
  };
}

export type CollectionDetailModel = ReturnType<typeof useCollectionDetailModel>;
