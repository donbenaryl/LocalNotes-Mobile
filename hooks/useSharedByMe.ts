import { useQuery } from "@tanstack/react-query";
import accountService from "@/http/account-api/account.services";
import { FEED_STALE_TIME_MS } from "@/constants/queryCache";
import {
  countSharedItems,
  EMPTY_SHARED_BY_ME,
  normalizeSharedByMe,
} from "@/utils/sharedBuckets";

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
      return normalizeSharedByMe(response.data?.data);
    },
  });

  const shared = data ?? EMPTY_SHARED_BY_ME;
  const totalCount = countSharedItems(shared);

  return { shared, totalCount, isPending, isError, isRefetching, refetch };
}
