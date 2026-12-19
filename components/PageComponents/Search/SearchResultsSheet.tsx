import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";

interface SearchResultsSheetProps {
  children: ReactNode;
  expandedHeightRatio?: number;
  maxExpandedHeight?: number;
  collapsedLabel?: string;
  onCollapsedChange?: (isCollapsed: boolean) => void;
  /** Optional parent-owned height so layout (e.g. map band) can track the sheet on the UI thread. */
  height?: SharedValue<number>;
  /** Fill the whole host as a plain panel: no drag handle, no gestures (used when there is no map). */
  fullHeight?: boolean;
  /** With `fullHeight`: distance from the host top (e.g. to clear floating filters). */
  topInset?: number;
}

export type SearchResultsSheetHandle = {
  collapse: () => void;
};

const HEADER_HEIGHT = 26;
export const SEARCH_RESULTS_SHEET_COLLAPSED_HEIGHT = 60;
export const SEARCH_RESULTS_SHEET_EXPANDED_HEIGHT_RATIO = 0.5;
export const SEARCH_RESULTS_SHEET_MIN_EXPANDED_HEIGHT = 260;
/** Matches the `rounded-t-2xl` class on the sheet container. */
export const SEARCH_RESULTS_SHEET_CORNER_RADIUS = 16;
const COLLAPSE_THRESHOLD = 1;
const SPRING_CONFIG = {
  damping: 22,
  stiffness: 220,
  mass: 0.8,
} as const;

function clamp(value: number, min: number, max: number) {
  "worklet";

  return Math.min(Math.max(value, min), max);
}

export const SearchResultsSheet = forwardRef<
  SearchResultsSheetHandle,
  SearchResultsSheetProps
>(function SearchResultsSheet(
  {
    children,
    expandedHeightRatio = SEARCH_RESULTS_SHEET_EXPANDED_HEIGHT_RATIO,
    maxExpandedHeight,
    collapsedLabel,
    onCollapsedChange,
    height,
    fullHeight = false,
    topInset = 0,
  },
  ref,
) {
  const { height: windowHeight } = useWindowDimensions();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const expandedHeight = useMemo(
    () =>
      Math.max(
        windowHeight * expandedHeightRatio,
        SEARCH_RESULTS_SHEET_MIN_EXPANDED_HEIGHT,
      ),
    [expandedHeightRatio, windowHeight],
  );
  const maxSnapHeight = useMemo(
    () =>
      Math.max(
        maxExpandedHeight ?? expandedHeight,
        expandedHeight,
        SEARCH_RESULTS_SHEET_MIN_EXPANDED_HEIGHT,
      ),
    [expandedHeight, maxExpandedHeight],
  );
  const snapHeights = useMemo(() => {
    const heights = [
      SEARCH_RESULTS_SHEET_COLLAPSED_HEIGHT,
      expandedHeight,
      maxSnapHeight,
    ];

    return heights.filter(
      (height, index) => heights.indexOf(height) === index,
    );
  }, [expandedHeight, maxSnapHeight]);

  const internalSheetHeight = useSharedValue(expandedHeight);
  const sheetHeight = height ?? internalSheetHeight;
  const panStartHeight = useSharedValue(expandedHeight);
  const collapsedState = useSharedValue(isCollapsed);

  useImperativeHandle(ref, () => ({
    collapse: () => {
      if (
        sheetHeight.value <=
        SEARCH_RESULTS_SHEET_COLLAPSED_HEIGHT + COLLAPSE_THRESHOLD
      ) {
        return;
      }
      collapsedState.value = true;
      sheetHeight.value = withSpring(
        SEARCH_RESULTS_SHEET_COLLAPSED_HEIGHT,
        SPRING_CONFIG,
      );
    },
  }));

  useEffect(() => {
    const nextHeight = collapsedState.value
      ? SEARCH_RESULTS_SHEET_COLLAPSED_HEIGHT
      : clamp(sheetHeight.value, expandedHeight, maxSnapHeight);
    sheetHeight.value = nextHeight;
  }, [collapsedState, expandedHeight, maxSnapHeight, sheetHeight]);

  useAnimatedReaction(
    () =>
      sheetHeight.value <=
      SEARCH_RESULTS_SHEET_COLLAPSED_HEIGHT + COLLAPSE_THRESHOLD,
    (isCollapsed, previousIsCollapsed) => {
      if (isCollapsed === previousIsCollapsed) return;

      collapsedState.value = isCollapsed;
      runOnJS(setIsCollapsed)(isCollapsed);
      if (onCollapsedChange) {
        runOnJS(onCollapsedChange)(isCollapsed);
      }
    },
    [onCollapsedChange],
  );

  const panGesture = Gesture.Pan()
    .onStart(() => {
      panStartHeight.value = sheetHeight.value;
    })
    .onUpdate((event) => {
      sheetHeight.value = clamp(
        panStartHeight.value - event.translationY,
        SEARCH_RESULTS_SHEET_COLLAPSED_HEIGHT,
        maxSnapHeight,
      );
    })
    .onEnd((event) => {
      const projectedHeight = clamp(
        sheetHeight.value - event.velocityY * 0.08,
        SEARCH_RESULTS_SHEET_COLLAPSED_HEIGHT,
        maxSnapHeight,
      );
      const nextSnapHeight = snapHeights.reduce((closestHeight, snapHeight) => {
        return Math.abs(snapHeight - projectedHeight) <
          Math.abs(closestHeight - projectedHeight)
          ? snapHeight
          : closestHeight;
      }, snapHeights[0]);

      sheetHeight.value = withSpring(
        nextSnapHeight,
        SPRING_CONFIG,
      );
    });

  const tapGesture = Gesture.Tap()
    .maxDuration(250)
    .onEnd((_event, success) => {
      if (!success || !collapsedState.value) return;

      collapsedState.value = false;
      sheetHeight.value = withSpring(expandedHeight, SPRING_CONFIG);
    });

  const sheetStyle = useAnimatedStyle(() => ({
    height: sheetHeight.value,
  }));

  const headerGesture = Gesture.Race(panGesture, tapGesture);

  return (
    <View
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        ...(fullHeight ? { top: topInset } : null),
      }}
    >
      <Animated.View
        className="overflow-hidden bg-page shadow-sm dark:border-dk-border dark:bg-dk-page"
        style={[
          styles.sheetColumn,
          fullHeight
            ? styles.fill
            : [
                {
                  borderTopLeftRadius: SEARCH_RESULTS_SHEET_CORNER_RADIUS,
                  borderTopRightRadius: SEARCH_RESULTS_SHEET_CORNER_RADIUS,
                },
                { shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 16 },
                sheetStyle,
              ],
        ]}
      >
        {fullHeight ? null : (
          <GestureDetector gesture={headerGesture}>
            <View
              className="flex-row items-center justify-center px-4"
              style={{ height: HEADER_HEIGHT }}
            >
              <View className="items-center justify-center px-3">
                <View className="h-1.5 w-24 rounded-full bg-gray-300 opacity-70 dark:bg-dk-select" />
              </View>
            </View>
          </GestureDetector>
        )}

        <View style={styles.body}>{children}</View>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  sheetColumn: { flexDirection: "column" },
  fill: { flex: 1 },
  body: { flex: 1, minHeight: 0 },
});
