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
  /** Block left in window coordinates. With `width`/`windowWidth`, off-screen pager pages are never near. */
  x?: number;
  width?: number;
  windowWidth?: number;
  /** Block top in window coordinates (from measureInWindow). */
  y: number;
  height: number;
  viewportHeight: number;
  marginRatio?: number;
}

/** True when a block, at its live window position, is within the margin of the viewport. */
export function isNearWindow({
  x,
  width,
  windowWidth,
  y,
  height,
  viewportHeight,
  marginRatio = FEED_WINDOW_MARGIN_RATIO,
}: NearWindowInput): boolean {
  if (x !== undefined && width !== undefined && windowWidth !== undefined) {
    if (x + width <= 0 || x >= windowWidth) return false;
  }
  const margin = viewportHeight * marginRatio;
  return y + height > -margin && y < viewportHeight + margin;
}

/** Distance from the bottom (px) at which the next feed page starts loading. */
export const LOAD_MORE_DISTANCE_PX = 240;

interface LoadMoreInput {
  distanceFromBottom: number;
  contentHeight: number;
  viewportHeight: number;
}

/**
 * True when scrolling should request the next page. Content shorter than 1.5
 * viewports (a skeleton, or a feed that is still laying out) is always "near
 * the bottom", so it must not chain page loads on its own.
 */
export function shouldLoadMore({
  distanceFromBottom,
  contentHeight,
  viewportHeight,
}: LoadMoreInput): boolean {
  if (viewportHeight <= 0 || contentHeight < viewportHeight * 1.5) return false;
  return distanceFromBottom < LOAD_MORE_DISTANCE_PX;
}

/** Blocks mounted before measurement; later blocks start as spacers. */
export const INITIAL_MOUNTED_BLOCKS = 3;

/** Initial mount state and spacer height for the block at `index`. */
export function getInitialBlockState(
  index: number,
  itemCount: number,
  estimatedItemHeight: number,
): { initialNear: boolean; estimatedHeight: number } {
  return {
    initialNear: index < INITIAL_MOUNTED_BLOCKS,
    estimatedHeight: itemCount * estimatedItemHeight,
  };
}

/** Splits `items` into consecutive chunks of at most `size` (size < 1 -> one chunk per item). */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  const step = Math.max(1, Math.floor(size));
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += step) {
    result.push(items.slice(i, i + step));
  }
  return result;
}
