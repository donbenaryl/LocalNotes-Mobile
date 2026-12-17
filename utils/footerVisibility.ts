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
