import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import businessService from "@/http/business-api/business.service";
import type { BusinessItemDAO } from "@/http/business-api/types";
import { dedupeById } from "@/utils/dedupeById";

interface SavedBusinessPage {
  businesses: BusinessItemDAO[];
  next: number | null;
}

async function fetchSavedPage(page: number): Promise<SavedBusinessPage> {
  const response = await businessService.fetchSavedBusinesses(page);
  if (response.error) {
    throw new Error(response.error.message);
  }
  return {
    businesses: response.data?.data ?? [],
    next: response.data?.pagination?.next ?? null,
  };
}

export function useSavedBusinesses(enabled = true) {
  const query = useInfiniteQuery({
    queryKey: ["saved-businesses"],
    queryFn: ({ pageParam }) => fetchSavedPage(pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.next ?? undefined,
    enabled,
  });

  const businesses = useMemo(
    () => dedupeById(query.data?.pages.flatMap((page) => page.businesses) ?? []),
    [query.data],
  );

  return {
    businesses,
    isPending: enabled && query.isPending,
    isError: query.isError,
    isRefetching: query.isRefetching && !query.isFetchingNextPage,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage ?? false,
    isFetchingNextPage: query.isFetchingNextPage,
  };
}
