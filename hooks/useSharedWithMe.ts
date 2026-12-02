import { useQuery } from "@tanstack/react-query";
import accountService from "@/http/account-api/account.services";
import type { SharedWithMeDAO } from "@/http/account-api/types";
import { FEED_STALE_TIME_MS } from "@/constants/queryCache";

export const SHARED_WITH_ME_QUERY_KEY = ["shared-with-me"] as const;

export const EMPTY_SHARED_WITH_ME: SharedWithMeDAO = {
  lists: [],
  picks: [],
  offers: [],
  businesses: [],
  profiles: [],
};

export function useSharedWithMe(enabled = true) {
  const { data, isPending, isError, isRefetching, refetch } = useQuery({
    queryKey: SHARED_WITH_ME_QUERY_KEY,
    enabled,
    staleTime: FEED_STALE_TIME_MS,
    queryFn: async () => {
      const response = await accountService.fetchSharedWithMe();
      if (response.error) {
        throw new Error(response.error.message ?? "Failed to load shared items");
      }
      return response.data?.data ?? EMPTY_SHARED_WITH_ME;
    },
  });

  const shared = data ?? EMPTY_SHARED_WITH_ME;
  const totalCount =
    shared.lists.length +
    shared.picks.length +
    shared.offers.length +
    shared.businesses.length +
    shared.profiles.length;

  return { shared, totalCount, isPending, isError, isRefetching, refetch };
}
