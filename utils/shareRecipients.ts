import type { searchUserDAO } from '@/http/account-api/types';

export const SHARE_RECIPIENT_LIMIT = 15;

type RecipientSource = {
  id: string;
  name: string;
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  profile_image_url?: string | null;
  is_followed?: boolean;
};

interface OrderShareRecipientsInput {
  meId: string;
  followers: RecipientSource[];
  following: RecipientSource[];
  others: RecipientSource[];
  limit?: number;
}

function toRecipient(user: RecipientSource): searchUserDAO {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    first_name: user.first_name,
    last_name: user.last_name,
    profile_image_url: user.profile_image_url,
  };
}

/**
 * Orders share recipients by relationship strength:
 * 1. mutuals (follow each other)
 * 2. people I follow who don't follow me
 * 3. people who follow me that I don't follow
 * 4. everyone else
 * Deduped, excludes the viewer, capped at `limit`.
 */
export function orderShareRecipients({
  meId,
  followers,
  following,
  others,
  limit = SHARE_RECIPIENT_LIMIT,
}: OrderShareRecipientsInput): searchUserDAO[] {
  const followerIds = new Set(followers.map((u) => u.id));
  const followingIds = new Set(following.map((u) => u.id));

  const mutuals = followers.filter(
    (u) => u.is_followed === true || followingIds.has(u.id),
  );
  const mutualIds = new Set(mutuals.map((u) => u.id));
  const iFollowOnly = following.filter((u) => !followerIds.has(u.id));
  const followersOnly = followers.filter((u) => !mutualIds.has(u.id));

  const seen = new Set<string>();
  const result: searchUserDAO[] = [];

  for (const tier of [mutuals, iFollowOnly, followersOnly, others]) {
    for (const user of tier) {
      if (result.length >= limit) return result;
      if (user.id === meId || seen.has(user.id)) continue;
      seen.add(user.id);
      result.push(toRecipient(user));
    }
  }
  return result;
}
