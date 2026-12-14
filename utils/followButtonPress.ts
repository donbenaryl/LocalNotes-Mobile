export type FollowButtonPressIntent = "noop" | "follow" | "confirm";

/** Decide what a FollowButton press should do before any network call. */
export function resolveFollowButtonPressIntent(
  isFollowed: boolean,
  loading: boolean,
): FollowButtonPressIntent {
  if (loading) return "noop";
  if (isFollowed) return "confirm";
  return "follow";
}
