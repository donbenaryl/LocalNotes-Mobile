interface ClearSearchInputHandlers {
  /** Empties the visible input. Runs synchronously so the field repaints first. */
  clearText: () => void;
  /** Light UI work that must land in the same batch as the cleared text (blur, close dropdown). */
  afterClear?: () => void;
  /** Heavy follow-up work (commit the empty query so results re-render). */
  commit: () => void;
  /** Runs `task` after the current frame's work has been flushed. */
  schedule?: (task: () => void) => void;
}

/**
 * Clearing the search box must feel instant. Committing the empty query re-renders every
 * result list, the map and the filter header in the same React batch as the input, so the field
 * would not repaint until all of that finished. Clear the text first, then commit on the next
 * frame so the input is already painted empty.
 */
export function clearSearchInput({
  clearText,
  afterClear,
  commit,
  schedule = (task) => {
    requestAnimationFrame(() => task());
  },
}: ClearSearchInputHandlers): void {
  clearText();
  afterClear?.();
  schedule(commit);
}
