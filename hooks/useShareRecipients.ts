import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import accountService from '@/http/account-api/account.services';
import { FEED_STALE_TIME_MS } from '@/constants/queryCache';
import { useFollowList } from '@/hooks/useFollowList';
import { useAuthStore } from '@/stores/useAuthStore';
import {
  orderShareRecipients,
  SHARE_RECIPIENT_LIMIT,
} from '@/utils/shareRecipients';

/**
 * Up to 15 LocalNotes users to share with, ordered mutuals → people I follow →
 * my followers → top creators.
 */
export function useShareRecipients(enabled: boolean) {
  const meId = useAuthStore((s) => s.user?.id) ?? '';
  const followers = useFollowList(meId, 'followers', enabled);
  const following = useFollowList(meId, 'following', enabled);

  const topCreators = useQuery({
    queryKey: ['share-top-creators'],
    enabled,
    staleTime: FEED_STALE_TIME_MS,
    queryFn: async () => {
      const response = await accountService.fetchTopCreators({
        account_type: 'Individual',
        limit: SHARE_RECIPIENT_LIMIT,
      });
      if (response.error) throw new Error(response.error.message);
      return response.data?.data ?? [];
    },
  });

  const recipients = useMemo(
    () =>
      orderShareRecipients({
        meId,
        followers: followers.users,
        following: following.users,
        others: topCreators.data ?? [],
      }),
    [meId, followers.users, following.users, topCreators.data],
  );

  return {
    recipients,
    isLoading:
      followers.isPending || following.isPending || topCreators.isPending,
  };
}
