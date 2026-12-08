import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { type ViewInstance, Platform, View, useWindowDimensions } from "react-native";
import { useFeedViewport } from "@/stores/useFeedViewportStore";
import {
  FEED_WINDOW_MARGIN_RATIO,
  FEED_WINDOW_UNMOUNT_MARGIN_RATIO,
  isNearWindow,
} from "@/utils/feedWindow";

interface WindowedBlockProps {
  children: ReactNode;
}

function AndroidWindowedBlock({ children }: WindowedBlockProps) {
  const ref = useRef<ViewInstance>(null);
  /** Last height measured while real children were mounted. */
  const contentHeightRef = useRef(0);
  const nearRef = useRef(true);
  const [near, setNear] = useState(true);
  const { width } = useWindowDimensions();
  const useViewport = useFeedViewport();
  const scrollY = useViewport((s) => s.scrollY);
  const viewportHeight = useViewport((s) => s.viewportHeight);
  const layoutEpoch = useViewport((s) => s.layoutEpoch);

  // Decided from the block's live window position, so it can never go stale
  // when content above shifts. Hysteresis: mount inside the tight margin,
  // unmount only outside the wide one.
  const measure = useCallback(() => {
    ref.current?.measureInWindow((_x, y, _w, measuredHeight) => {
      if (measuredHeight <= 0) return;
      if (nearRef.current) contentHeightRef.current = measuredHeight;
      const height = contentHeightRef.current || measuredHeight;
      const next = isNearWindow({
        y,
        height,
        viewportHeight: useViewport.getState().viewportHeight,
        marginRatio: nearRef.current
          ? FEED_WINDOW_UNMOUNT_MARGIN_RATIO
          : FEED_WINDOW_MARGIN_RATIO,
      });
      if (next === nearRef.current) return;
      nearRef.current = next;
      setNear(next);
    });
  }, [useViewport]);

  useEffect(() => {
    measure();
  }, [measure, scrollY, layoutEpoch, viewportHeight, width]);

  const spacerHeight = contentHeightRef.current;

  return (
    <View ref={ref} collapsable={false} onLayout={measure}>
      {near || spacerHeight <= 0 ? (
        children
      ) : (
        <View style={{ height: spacerHeight }} />
      )}
    </View>
  );
}

/**
 * Keeps `children` mounted only while near the viewport; otherwise swaps them
 * for a same-height spacer so a long non-virtualized feed stays cheap to draw
 * and releases offscreen image bitmaps. Android only (iOS renders children).
 */
export function WindowedBlock({ children }: WindowedBlockProps) {
  if (Platform.OS !== "android") return <>{children}</>;
  return <AndroidWindowedBlock>{children}</AndroidWindowedBlock>;
}
