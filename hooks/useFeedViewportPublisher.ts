import { useCallback, useEffect, useRef } from "react";
import type { LayoutChangeEvent } from "react-native";
import type { FeedViewportStoreHook } from "@/stores/useFeedViewportStore";

/**
 * Publishes a scroll container's viewport height, content-size changes and
 * scroll position into a feed viewport store so `WindowedBlock`s re-measure.
 * Windowed blocks swapping children <-> spacer resize the content; only a real
 * height change bumps the epoch, and at most once per frame, so block swaps
 * cannot feed back into more swaps.
 */
export function useFeedViewportPublisher(store: FeedViewportStoreHook) {
  const lastContentHeightRef = useRef(0);
  const epochFrameRef = useRef<ReturnType<typeof requestAnimationFrame> | null>(
    null,
  );

  const publishScrollY = useCallback(
    (y: number) => {
      store.getState().setScrollY(y);
    },
    [store],
  );

  const onContentSizeChange = useCallback(
    (_w: number, height: number) => {
      if (Math.abs(height - lastContentHeightRef.current) < 2) return;
      lastContentHeightRef.current = height;
      if (epochFrameRef.current !== null) return;
      epochFrameRef.current = requestAnimationFrame(() => {
        epochFrameRef.current = null;
        store.getState().bumpLayoutEpoch();
      });
    },
    [store],
  );

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      store.getState().setViewportHeight(event.nativeEvent.layout.height);
    },
    [store],
  );

  useEffect(
    () => () => {
      if (epochFrameRef.current !== null) {
        cancelAnimationFrame(epochFrameRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    store.getState().reset();
    return () => store.getState().reset();
  }, [store]);

  return { publishScrollY, onContentSizeChange, onLayout };
}
