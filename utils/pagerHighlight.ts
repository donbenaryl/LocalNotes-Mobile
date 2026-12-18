/**
 * Fraction of a page drag after which the tab bar treats the neighbouring
 * sub-tab as active. Small on purpose: the underline follows the finger instead
 * of waiting for the halfway point.
 */
export const PAGER_HIGHLIGHT_THRESHOLD = 0.15;

/**
 * Which tab the bar should highlight for a pager scroll frame.
 *
 * `position + offset` is the pager's fractional page. The threshold is applied
 * relative to `anchorIndex` (the page the drag started from) so it is the same
 * in both directions — `offset > t ? position + 1 : position` only flips at
 * 85% when dragging backwards. Jumps of more than one page (flings,
 * programmatic moves) fall back to the nearest page.
 *
 * Runs on the UI thread inside a pager scroll worklet.
 */
export function resolvePagerHighlightIndex(
  position: number,
  offset: number,
  anchorIndex: number,
  pageCount: number,
  threshold?: number,
): number {
  "worklet";
  if (pageCount <= 0) return 0;
  // Resolved in the body, not as a default parameter: the worklet plugin only
  // captures closure variables referenced in the body, so a default-parameter
  // reference is undefined on the UI runtime.
  const t = threshold ?? PAGER_HIGHLIGHT_THRESHOLD;

  const progress = position + offset;
  const delta = progress - anchorIndex;

  let index: number;
  if (Math.abs(delta) > 1) {
    index = Math.round(progress);
  } else if (delta > t) {
    index = anchorIndex + 1;
  } else if (delta < -t) {
    index = anchorIndex - 1;
  } else {
    index = anchorIndex;
  }

  return Math.min(Math.max(index, 0), pageCount - 1);
}
