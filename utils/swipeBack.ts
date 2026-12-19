/** Horizontal travel (px) after which a right swipe closes the screen. */
export const SWIPE_BACK_DISTANCE = 72;
/** Rightward velocity (px/s) that closes the screen regardless of distance. */
export const SWIPE_BACK_VELOCITY = 700;
/** Horizontal movement (px) before the pan activates; vertical scrolling wins below this. */
export const SWIPE_BACK_ACTIVE_OFFSET_X = 20;
/** Vertical movement (px) that cancels the pan so scrolling takes over. */
export const SWIPE_BACK_FAIL_OFFSET_Y = 16;
/** iOS: width (px) of the left edge where the swipe may start, like the native back gesture. */
export const SWIPE_BACK_EDGE_WIDTH = 28;

/** True when a finished pan counts as a swipe back (rightward only). */
export function shouldCommitSwipeBack(translationX: number, velocityX: number): boolean {
  "worklet";
  return translationX > SWIPE_BACK_DISTANCE || velocityX > SWIPE_BACK_VELOCITY;
}
