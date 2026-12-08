import { Dimensions } from "react-native";
import { create } from "zustand";

/**
 * Coarse scroll/viewport state for windowed feeds (Android Home). `scrollY`
 * only updates every FEED_SCROLL_STEP_PX, and `layoutEpoch` bumps when content
 * size changes so blocks re-measure.
 */
interface FeedViewportStore {
  scrollY: number;
  viewportHeight: number;
  layoutEpoch: number;
  setScrollY: (scrollY: number) => void;
  setViewportHeight: (viewportHeight: number) => void;
  bumpLayoutEpoch: () => void;
  reset: () => void;
}

export const useFeedViewportStore = create<FeedViewportStore>((set) => ({
  scrollY: 0,
  viewportHeight: Dimensions.get("window").height,
  layoutEpoch: 0,
  setScrollY: (scrollY) =>
    set((state) => (state.scrollY === scrollY ? state : { scrollY })),
  setViewportHeight: (viewportHeight) =>
    set((state) =>
      state.viewportHeight === viewportHeight ? state : { viewportHeight },
    ),
  bumpLayoutEpoch: () =>
    set((state) => ({ layoutEpoch: state.layoutEpoch + 1 })),
  reset: () =>
    set((state) => ({ scrollY: 0, layoutEpoch: state.layoutEpoch + 1 })),
}));
