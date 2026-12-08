import { createContext, useContext } from "react";
import { Dimensions } from "react-native";
import { create } from "zustand";

/**
 * Coarse scroll/viewport state for windowed feeds (Android). `scrollY` only
 * updates every FEED_SCROLL_STEP_PX, and `layoutEpoch` bumps when content size
 * changes so blocks re-measure.
 */
export interface FeedViewportStore {
  scrollY: number;
  viewportHeight: number;
  layoutEpoch: number;
  setScrollY: (scrollY: number) => void;
  setViewportHeight: (viewportHeight: number) => void;
  bumpLayoutEpoch: () => void;
  reset: () => void;
}

/** Each independently scrolling feed gets its own store (see FeedViewportContext). */
export function createFeedViewportStore() {
  return create<FeedViewportStore>((set) => ({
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
}

export type FeedViewportStoreHook = ReturnType<typeof createFeedViewportStore>;

/** Default store: the Home section's outer scroll view. */
export const useFeedViewportStore = createFeedViewportStore();

/**
 * Scopes windowed blocks to a specific scroll container. Without a provider,
 * blocks use the default (Home) store.
 */
export const FeedViewportContext =
  createContext<FeedViewportStoreHook>(useFeedViewportStore);

export function useFeedViewport(): FeedViewportStoreHook {
  return useContext(FeedViewportContext);
}
