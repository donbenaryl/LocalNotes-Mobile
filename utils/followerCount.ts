/** Optimistic follower count while local follow state differs from the server snapshot. */
export function resolveOptimisticFollowerCount(
  baseCount: number,
  initialIsFollowed: boolean,
  isFollowed: boolean,
): number {
  const base = Math.max(0, Number(baseCount) || 0);
  if (initialIsFollowed === isFollowed) return base;
  return Math.max(0, base + (isFollowed ? 1 : -1));
}
