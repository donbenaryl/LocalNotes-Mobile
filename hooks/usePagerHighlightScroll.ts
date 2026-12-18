import type { PagerViewOnPageScrollEvent } from "react-native-pager-view";
import { useEvent, type SharedValue } from "react-native-reanimated";
import {
  PAGER_HIGHLIGHT_THRESHOLD,
  resolvePagerHighlightIndex,
} from "@/utils/pagerHighlight";

/** A scroll frame this close to a whole page counts as "at rest on it". */
const AT_REST_EPSILON = 0.001;

interface UsePagerHighlightScrollOptions {
  /** Tab-bar highlight; written on the UI thread every scroll frame. */
  highlightIndex: SharedValue<number> | undefined;
  /** Page the current drag started from. */
  anchorIndex: SharedValue<number>;
  pageCount: SharedValue<number>;
}

/**
 * Reanimated `onPageScroll` handler for an animated PagerView that moves the
 * tab highlight on the UI thread, in the same frame as the page content. No JS
 * runs during the drag, so a busy JS thread cannot delay or reorder it.
 */
export function usePagerHighlightScroll({
  highlightIndex,
  anchorIndex,
  pageCount,
}: UsePagerHighlightScrollOptions) {
  return useEvent<PagerViewOnPageScrollEvent>(
    (event) => {
      "worklet";
      if (!highlightIndex) return;
      const { position, offset } = event;
      const progress = position + offset;
      const nearest = Math.round(progress);
      // Re-anchor whenever the pager sits on a whole page: the start of every
      // drag and the end of every transition.
      if (Math.abs(progress - nearest) < AT_REST_EPSILON) {
        anchorIndex.set(nearest);
      }
      const next = resolvePagerHighlightIndex(
        position,
        offset,
        anchorIndex.get(),
        pageCount.get(),
        PAGER_HIGHLIGHT_THRESHOLD,
      );
      if (highlightIndex.get() !== next) highlightIndex.set(next);
    },
    ["onPageScroll"],
  );
}
