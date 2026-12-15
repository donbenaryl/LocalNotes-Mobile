/**
 * iOS can't present a native modal while another one is still dismissing, so
 * opening a list from the pick sheet must close the sheet first and present the
 * list only after the slide-down (280ms in `Modal`) has finished.
 */
export const PICK_DISMISS_DELAY_MS = 350;

interface OpenListFromPickArgs {
  close: () => void;
  open: () => void;
  delayMs?: number;
}

/** Closes the pick sheet, then opens the list. Returns a cancel function. */
export function openListFromPick({
  close,
  open,
  delayMs = PICK_DISMISS_DELAY_MS,
}: OpenListFromPickArgs): () => void {
  close();
  const handle = setTimeout(open, delayMs);
  return () => clearTimeout(handle);
}
