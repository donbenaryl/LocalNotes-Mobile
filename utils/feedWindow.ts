/** Coarse scroll step (px) at which the windowed feed re-evaluates its blocks. */
export const FEED_SCROLL_STEP_PX = 250;
/** Blocks within this many viewport heights of the viewport stay mounted. */
export const FEED_WINDOW_MARGIN_RATIO = 1.5;
/**
 * Mounted blocks only unmount once they leave this wider margin (hysteresis),
 * so a block on the mount boundary cannot flip mounted/unmounted every step.
 */
export const FEED_WINDOW_UNMOUNT_MARGIN_RATIO = 2.5;

interface NearViewportInput {
  /** Block top in scroll-content coordinates. */
  contentY: number;
  height: number;
  scrollY: number;
  viewportHeight: number;
  /** Viewport multiples kept around the viewport. Defaults to the mount margin. */
  marginRatio?: number;
}

/** True when a block overlaps the viewport expanded by the window margin. */
export function isNearViewport({
  contentY,
  height,
  scrollY,
  viewportHeight,
  marginRatio = FEED_WINDOW_MARGIN_RATIO,
}: NearViewportInput): boolean {
  const margin = viewportHeight * marginRatio;
  return (
    contentY + height > scrollY - margin &&
    contentY < scrollY + viewportHeight + margin
  );
}

interface NearWindowInput {
  /** Block top in window coordinates (from measureInWindow). */
  y: number;
  height: number;
  viewportHeight: number;
  marginRatio?: number;
}

/** True when a block, at its live window position, is within the margin of the viewport. */
export function isNearWindow({
  y,
  height,
  viewportHeight,
  marginRatio = FEED_WINDOW_MARGIN_RATIO,
}: NearWindowInput): boolean {
  const margin = viewportHeight * marginRatio;
  return y + height > -margin && y < viewportHeight + margin;
}
