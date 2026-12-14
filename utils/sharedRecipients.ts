import type { SharedRecipientDAO } from "@/http/account-api/types";
import type { UnifiedSearchPersonDAO } from "@/http/search-api/type";

interface RecipientNameSource {
  username?: string | null;
}

/** Username trimmed, or the fallback when missing/blank. */
export function getRecipientDisplayName(
  recipient: RecipientNameSource,
  fallback: string,
): string {
  return recipient.username?.trim() || fallback;
}

/**
 * Edge-to-edge Android: extra bottom space so sheet content clears the system
 * navigation bar. Matches the pattern used by UnfollowConfirmSheet.
 */
export function getAndroidSheetBottomInset(
  platform: string,
  insetBottom: number,
): number {
  return platform === "android" ? Math.max(0, insetBottom - 14) : 0;
}

/** Adapt a shared-with recipient to the shape `PeopleCard` renders. */
export function recipientToPerson(
  recipient: SharedRecipientDAO,
  fallbackName: string,
): UnifiedSearchPersonDAO {
  return {
    id: recipient.id,
    name: recipient.name,
    username: getRecipientDisplayName(recipient, fallbackName),
    first_name: recipient.first_name ?? null,
    last_name: recipient.last_name ?? null,
    profile_image_url: recipient.profile_image_url ?? recipient.profile_image ?? null,
    bio: recipient.bio ?? null,
    personality_description: recipient.personality_description ?? null,
    personality_name: recipient.personality_name ?? null,
    personality_color: recipient.personality_color ?? null,
    followers_count: recipient.followers_count ?? 0,
    list_count: recipient.list_count ?? 0,
    match: recipient.match ?? null,
    is_followed: recipient.is_followed ?? false,
  };
}
