interface FooterVisibilityInput {
  /** The (tabs) route is the focused screen (no stack screen pushed over it). */
  isFocused: boolean;
  /** The active section hides the footer (e.g. Search). */
  isFooterHidden: boolean;
}

/**
 * Whether the GuardedFooter is actually on screen. The (tabs) layout stays
 * mounted under pushed (stack) screens, so mounted is not the same as visible.
 */
export function isFooterShown({
  isFocused,
  isFooterHidden,
}: FooterVisibilityInput): boolean {
  return isFocused && !isFooterHidden;
}

/**
 * Whether a GuardedFooter instance may write to the FAB store. The (tabs)
 * footer stays mounted under stack screens that render their own footer, so
 * only the instance on the focused screen publishes — otherwise the covered
 * one's cleanup can overwrite the visible one's state.
 */
export function shouldPublishFooterState({
  isFocused,
}: Pick<FooterVisibilityInput, 'isFocused'>): boolean {
  return isFocused;
}
