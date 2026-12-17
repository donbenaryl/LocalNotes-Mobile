import { useMemo } from "react";
import { useMyCollections } from "@/hooks/useMyCollections";
import { useSavedCollections } from "@/hooks/useSavedCollections";
import { mergeCollections } from "@/utils/mergeCollections";

/** Saved > Collections: my root collections plus other users' collections I saved or liked. */
export function useSavedTabCollections({ enabled = true }: { enabled?: boolean } = {}) {
  const mine = useMyCollections({ enabled });
  const saved = useSavedCollections({ enabled });

  const collections = useMemo(
    () => mergeCollections(mine.collections, saved.collections),
    [mine.collections, saved.collections],
  );

  return {
    collections,
    isPending: mine.isPending || saved.isPending,
    isError: mine.isError || saved.isError,
    isRefetching: mine.isRefetching || saved.isRefetching,
    refetch: () => Promise.all([mine.refetch(), saved.refetch()]),
    fetchNextPage: () => {
      if (mine.hasNextPage) void mine.fetchNextPage();
      if (saved.hasNextPage) void saved.fetchNextPage();
    },
    hasNextPage: mine.hasNextPage || saved.hasNextPage,
    isFetchingNextPage: mine.isFetchingNextPage || saved.isFetchingNextPage,
  };
}
