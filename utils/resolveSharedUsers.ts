import accountService from '@/http/account-api/account.services';
import type { searchUserDAO } from '@/http/account-api/types';

/** Resolves user ids to display details; falls back to the raw id if a lookup fails. */
export async function resolveSharedUsers(userIds: string[]): Promise<searchUserDAO[]> {
  if (userIds.length === 0) return [];

  return Promise.all(
    userIds.map(async (userId) => {
      try {
        const response = await accountService.fetchOtherUser(userId);
        const profile = response.data?.data;
        if (profile) {
          return {
            id: userId,
            name: profile.name,
            username: profile.username,
            first_name: profile.first_name,
            last_name: profile.last_name,
            profile_image_url: profile.profile_image_url,
          };
        }
      } catch {
        // Fall back to showing the raw id if profile lookup fails.
      }
      return { id: userId, name: userId };
    }),
  );
}
