/** LocalNotesButton (md: py-4 + one text line) height. */
const FOOTER_BUTTON_HEIGHT = 56;
/** BottomWrapper vertical padding: `py-3` (12 top + 12 bottom). */
const FOOTER_VERTICAL_PADDING = 24;
/** BottomWrapper adds this on top of the bottom safe-area inset. */
const FOOTER_EXTRA_BOTTOM_PADDING = 8;
/** Gap kept between the last content row and the footer's top edge. */
const FOOTER_BREATHING_ROOM = 16;

/**
 * Bottom padding that scrollable sheet content needs so nothing sits under the
 * absolutely-positioned `BottomWrapper` footer rendered by `Modal`.
 */
export function getFooterClearance(insetBottom: number): number {
  const inset = Math.max(0, insetBottom);
  return (
    FOOTER_BUTTON_HEIGHT +
    FOOTER_VERTICAL_PADDING +
    FOOTER_EXTRA_BOTTOM_PADDING +
    inset +
    FOOTER_BREATHING_ROOM
  );
}
