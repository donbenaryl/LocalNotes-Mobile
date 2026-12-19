import { useCallback, useMemo, useRef, useState } from "react";
import {
  type ViewInstance,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import {
  SectionPager,
  type SectionPagerPage,
} from "@/components/ui/SectionPager";
import {
  SEARCH_RESULTS_SHEET_COLLAPSED_HEIGHT,
  SEARCH_RESULTS_SHEET_CORNER_RADIUS,
  SEARCH_RESULTS_SHEET_EXPANDED_HEIGHT_RATIO,
  SEARCH_RESULTS_SHEET_MIN_EXPANDED_HEIGHT,
  SearchResultsSheet,
  type SearchResultsSheetHandle,
} from "@/components/PageComponents/Search/SearchResultsSheet";
import { SearchSheetProvider } from "@/components/PageComponents/Search/SearchSheetContext";
import { SharedSearchMap } from "@/components/PageComponents/Search/SharedSearchMap";
import { getFilterHeaderInset } from "@/utils/searchSheetInset";
import { useSearchChromeStore } from "@/stores/useSearchChromeStore";

const SHEET_HEADER_CLEARANCE = 12;

interface SearchResultsStageProps {
  activeTab: string;
  pages: SectionPagerPage[];
  onActiveIdChange: (id: string) => void;
  /** UI-thread tab highlight shared with the chrome's `Tabs`. */
  highlightIndex: SharedValue<number>;
}

/**
 * Everything under the Search chrome: ONE map and ONE results sheet shared by
 * every tab. The tab pages slide inside the sheet body, so switching tabs only
 * swaps the list and the pins; the native MapView is never remounted.
 */
export function SearchResultsStage({
  activeTab,
  pages,
  onActiveIdChange,
  highlightIndex,
}: SearchResultsStageProps) {
  const { height: windowHeight } = useWindowDimensions();
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false);
  const [hostSize, setHostSize] = useState({ width: 0, height: 0 });
  const [hostTop, setHostTop] = useState<number | null>(null);
  const hostRef = useRef<ViewInstance>(null);
  const sheetRef = useRef<SearchResultsSheetHandle>(null);
  // People are never plotted (their location is private), so that tab has no map.
  const showMap = activeTab !== "people";
  const filterHeaderBottom = useSearchChromeStore((s) => s.filterHeaderBottom);

  // The sheet is anchored to the host's bottom, and filterHeaderBottom is in
  // window coordinates. Work in the host's frame (not useWindowDimensions) so
  // Android system-bar/edge-to-edge differences can't push the sheet under the
  // filter header.
  const maxExpandedHeight = useMemo(() => {
    if (
      filterHeaderBottom === null ||
      hostTop === null ||
      hostSize.height <= 0
    ) {
      return undefined;
    }

    return Math.max(
      hostSize.height -
        (filterHeaderBottom - hostTop) -
        SHEET_HEADER_CLEARANCE,
      SEARCH_RESULTS_SHEET_MIN_EXPANDED_HEIGHT,
    );
  }, [filterHeaderBottom, hostSize.height, hostTop]);

  const fullHeightTopInset = getFilterHeaderInset(
    filterHeaderBottom,
    hostTop,
    SHEET_HEADER_CLEARANCE,
  );

  const defaultSheetHeight = useMemo(
    () =>
      Math.max(
        windowHeight * SEARCH_RESULTS_SHEET_EXPANDED_HEIGHT_RATIO,
        SEARCH_RESULTS_SHEET_MIN_EXPANDED_HEIGHT,
      ),
    [windowHeight],
  );
  const sheetHeight = useSharedValue(defaultSheetHeight);
  const mapBandStyle = useAnimatedStyle(() => ({
    // Android TextureView blanks if a sibling sheet overlaps the map, so the
    // band stops at the sheet — except for the corner radius, so the map shows
    // through the sheet's rounded top corners like on iOS.
    marginBottom:
      Platform.OS === "android"
        ? Math.max(sheetHeight.value - SEARCH_RESULTS_SHEET_CORNER_RADIUS, 0)
        : 0,
  }));

  /** Settled visible map height for camera fitting — not updated every drag frame. */
  const visibleMapHeight = useMemo(() => {
    if (hostSize.height <= 0) return 0;
    const sheetInset = isSheetCollapsed
      ? SEARCH_RESULTS_SHEET_COLLAPSED_HEIGHT
      : defaultSheetHeight;
    return Math.max(hostSize.height - sheetInset, 0);
  }, [defaultSheetHeight, hostSize.height, isSheetCollapsed]);

  const handleMapInteraction = useCallback(() => {
    sheetRef.current?.collapse();
  }, []);

  const isCollapsed = showMap && isSheetCollapsed;
  const sheetState = useMemo(() => ({ isCollapsed }), [isCollapsed]);

  return (
    <View
      ref={hostRef}
      collapsable={false}
      className="bg-transparent"
      style={styles.host}
      onLayout={(event) => {
        hostRef.current?.measureInWindow((_x, y) => setHostTop(y));
        const { width, height } = event.nativeEvent.layout;
        if (
          width > 0 &&
          height > 0 &&
          (width !== hostSize.width || height !== hostSize.height)
        ) {
          setHostSize({ width, height });
        }
      }}
    >
      <Animated.View
        collapsable={false}
        style={[styles.mapBand, mapBandStyle]}
      >
        {showMap && hostSize.width > 0 ? (
          <SharedSearchMap
            activeTab={activeTab}
            mapWidth={hostSize.width}
            mapHeight={visibleMapHeight > 0 ? visibleMapHeight : undefined}
            onUserInteraction={handleMapInteraction}
          />
        ) : null}
      </Animated.View>

      <SearchResultsSheet
        ref={sheetRef}
        onCollapsedChange={setIsSheetCollapsed}
        maxExpandedHeight={maxExpandedHeight}
        height={sheetHeight}
        fullHeight={!showMap}
        topInset={fullHeightTopInset}
      >
        <SearchSheetProvider value={sheetState}>
          <View
            pointerEvents={isCollapsed ? "none" : "auto"}
            style={styles.fill}
          >
            <SectionPager
              sectionId="search"
              pages={pages}
              lazy
              fill
              activeId={activeTab}
              onActiveIdChange={onActiveIdChange}
              highlightIndex={highlightIndex}
            />
          </View>
        </SearchSheetProvider>
      </SearchResultsSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1, minHeight: 0, backgroundColor: "transparent" },
  fill: { flex: 1, minHeight: 0, backgroundColor: "transparent" },
  /**
   * Flex band above the sheet. On Android, live marginBottom keeps the sheet
   * from overlapping the TextureView (that blanks the map). On iOS the map
   * fills the host so the layout has no page-colored fill behind the sheet.
   */
  mapBand: {
    flex: 1,
    minHeight: 0,
    width: "100%",
    backgroundColor: "transparent",
  },
});
