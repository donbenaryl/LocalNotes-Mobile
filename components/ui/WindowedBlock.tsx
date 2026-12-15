import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { type ViewInstance, View, useWindowDimensions } from "react-native";
import { useFeedViewport } from "@/stores/useFeedViewportStore";
import {
  FEED_WINDOW_MARGIN_RATIO,
  FEED_WINDOW_UNMOUNT_MARGIN_RATIO,
  isNearWindow,
} from "@/utils/feedWindow";

interface WindowedBlockProps {
  children: ReactNode;
  /**
   * Mount children before the first measurement. Pass false for blocks that
   * start far down a long feed so they don't all mount (and decode images) at once.
   */
  initialNear?: boolean;
  /** Spacer height used until the block has been measured with real children. */
  estimatedHeight?: number;
}

function MeasuredWindowedBlock({
  children,
  initialNear = true,
  estimatedHeight = 0,
}: WindowedBlockProps) {
  const ref = useRef<ViewInstance>(null);
  /** Last height measured while real children were mounted. */
  const contentHeightRef = useRef(initialNear ? 0 : estimatedHeight);
  const nearRef = useRef(initialNear);
  const [near, setNear] = useState(initialNear);
  const [spacerHeight, setSpacerHeight] = useState(
    initialNear ? 0 : estimatedHeight,
  );
  const { width } = useWindowDimensions();
  const useViewport = useFeedViewport();
  const scrollY = useViewport((s) => s.scrollY);
  const viewportHeight = useViewport((s) => s.viewportHeight);
  const layoutEpoch = useViewport((s) => s.layoutEpoch);

  // Decided from the block's live window position, so it can never go stale
  // when content above shifts. Hysteresis: mount inside the tight margin,
  // unmount only outside the wide one.
  const measure = useCallback(() => {
    ref.current?.measureInWindow((x, y, measuredWidth, measuredHeight) => {
      if (measuredHeight <= 0) return;
      if (nearRef.current) {
        contentHeightRef.current = measuredHeight;
        setSpacerHeight(measuredHeight);
      }
      const height = contentHeightRef.current || measuredHeight;
      const next = isNearWindow({
        x,
        width: measuredWidth,
        windowWidth: width,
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
  }, [useViewport, width]);

  useEffect(() => {
    measure();
  }, [measure, scrollY, layoutEpoch, viewportHeight, width]);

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
 * and releases offscreen image bitmaps. Used on iOS and Android: an unwindowed
 * 200-card feed exhausts memory on iOS.
 */
export function WindowedBlock(props: WindowedBlockProps) {
  return <MeasuredWindowedBlock {...props} />;
}
