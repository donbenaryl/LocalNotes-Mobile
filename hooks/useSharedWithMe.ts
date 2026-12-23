import { useQuery } from "@tanstack/react-query";
import accountService from "@/http/account-api/account.services";
import { FEED_STALE_TIME_MS } from "@/constants/queryCache";
import {
  countSharedItems,
  EMPTY_SHARED_WITH_ME,
  normalizeSharedWithMe,
} from "@/utils/sharedBuckets";

export const SHARED_WITH_ME_QUERY_KEY = ["shared-with-me"] as const;

export { EMPTY_SHARED_WITH_ME };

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
      return normalizeSharedWithMe(response.data?.data);
    },
  });

  const shared = data ?? EMPTY_SHARED_WITH_ME;
  const totalCount = countSharedItems(shared);

  return { shared, totalCount, isPending, isError, isRefetching, refetch };
}
