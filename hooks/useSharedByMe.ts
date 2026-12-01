import { useQuery } from "@tanstack/react-query";
import accountService from "@/http/account-api/account.services";
import type { SharedByMeDAO } from "@/http/account-api/types";
import { FEED_STALE_TIME_MS } from "@/constants/queryCache";

const EMPTY_SHARED_BY_ME: SharedByMeDAO = {
  lists: [],
  picks: [],
  offers: [],
  businesses: [],
  profiles: [],
};

export function useSharedByMe(enabled = true) {
  const { data, isPending, isError, isRefetching, refetch } = useQuery({
    queryKey: ["shared-by-me"],
    enabled,
    staleTime: FEED_STALE_TIME_MS,
    queryFn: async () => {
      const response = await accountService.fetchSharedByMe();
      if (response.error) {
        throw new Error(response.error.message ?? "Failed to load shared items");
      }
      return response.data?.data ?? EMPTY_SHARED_BY_ME;
    },
  });

  const shared = data ?? EMPTY_SHARED_BY_ME;
  const totalCount =
    shared.lists.length +
    shared.picks.length +
    shared.offers.length +
    shared.businesses.length +
    shared.profiles.length;

  return { shared, totalCount, isPending, isError, isRefetching, refetch };
}
