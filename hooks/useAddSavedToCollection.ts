import { useEffect, useMemo } from "react";
import { useCollectionItems } from "@/hooks/useCollectionItems";
import { useProfile, useProfilePicks } from "@/hooks/useProfileList";
import { useSavedBusinesses } from "@/hooks/useSavedBusinesses";
import { useSavedCollections } from "@/hooks/useSavedCollections";
import { buildAddedKeys, filterNotInCollection, onlySaved } from "@/utils/collectionAddCandidates";

/**
 * Everything the user saved that is not yet in `collectionId`, per type. Nothing is fetched
 * until `enabled`. The collection's items are paged in fully first so a member on a later page
 * is never offered again.
 */
export function useAddSavedToCollection(collectionId: string, enabled: boolean) {
  const members = useCollectionItems(collectionId, enabled);
  const picks = useProfilePicks("Favorites only", enabled);
  const lists = useProfile({ category: "saved", dto: { status: "" }, enabled });
  const businesses = useSavedBusinesses(enabled);
  const collections = useSavedCollections({ enabled });

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = members;
  useEffect(() => {
    if (enabled && hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [enabled, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const membersLoading = members.isPending || members.hasNextPage;
  const addedKeys = useMemo(() => buildAddedKeys(members.items), [members.items]);

  const pickItems = useMemo(
    () => filterNotInCollection(picks.picks, "pick", addedKeys),
    [picks.picks, addedKeys],
  );
  const listItems = useMemo(
    () => filterNotInCollection(lists.list, "list", addedKeys),
    [lists.list, addedKeys],
  );
  const businessItems = useMemo(
    () => filterNotInCollection(businesses.businesses, "business", addedKeys),
    [businesses.businesses, addedKeys],
  );
  const collectionItems = useMemo(
    () => filterNotInCollection(onlySaved(collections.collections), "collection", addedKeys, collectionId),
    [collections.collections, addedKeys, collectionId],
  );

  return {
    picks: {
      items: pickItems,
      isPending: picks.isPending || membersLoading,
      isError: picks.isError || members.isError,
      refetch: () => void picks.refetch(),
    },
    lists: {
      items: listItems,
      isPending: lists.isPending || membersLoading,
      isError: lists.isError || members.isError,
      refetch: () => void lists.refetch(),
    },
    businesses: {
      items: businessItems,
      isPending: businesses.isPending || membersLoading,
      isError: businesses.isError || members.isError,
      refetch: () => void businesses.refetch(),
      hasNextPage: businesses.hasNextPage,
      isFetchingNextPage: businesses.isFetchingNextPage,
      fetchNextPage: () => void businesses.fetchNextPage(),
    },
    collections: {
      items: collectionItems,
      isPending: collections.isPending || membersLoading,
      isError: collections.isError || members.isError,
      refetch: () => void collections.refetch(),
      hasNextPage: collections.hasNextPage,
      isFetchingNextPage: collections.isFetchingNextPage,
      fetchNextPage: () => void collections.fetchNextPage(),
    },
  };
}
