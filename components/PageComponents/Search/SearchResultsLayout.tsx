import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { type ViewInstance,
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { SpinLoader } from "@/components/ui/SpinLoader";
import { AppRefreshControl } from "@/components/ui/AppRefreshControl";
import { ScrollToTopButton } from "@/components/ui/ScrollToTopButton";
import {
  SearchMap,
  type SearchMapMode,
} from "@/components/PageComponents/Search/SearchMap";
import {
  SEARCH_RESULTS_SHEET_COLLAPSED_HEIGHT,
  SEARCH_RESULTS_SHEET_CORNER_RADIUS,
  SEARCH_RESULTS_SHEET_EXPANDED_HEIGHT_RATIO,
  SEARCH_RESULTS_SHEET_MIN_EXPANDED_HEIGHT,
  SearchResultsSheet,
  type SearchResultsSheetHandle,
} from "@/components/PageComponents/Search/SearchResultsSheet";
import type { BusinessItemDAO } from "@/http/business-api/types";
import type { ListItemDAO, ListItemPublic } from "@/http/list-api/types";
import type { UnifiedSearchPersonDAO } from "@/http/search-api/type";
import { getSearchLoadingState } from "@/utils/searchLoadingState";
import { useScrollToTopControl } from "@/hooks/useScrollToTopControl";
import { useSearchChromeStore } from "@/stores/useSearchChromeStore";
import { useSearchStore } from "@/stores/useSearchStore";

type SearchResultsKind =
  | "all"
  | "lists"
  | "collections"
  | "places"
  | "people"
  | "picks";
const SHEET_HEADER_CLEARANCE = 12;

interface SearchResultsLayoutProps<T> {
  mode: SearchMapMode;
  resultsKind: SearchResultsKind;
  listsForMap?: ListItemDAO[];
  businessesForMap?: BusinessItemDAO[];
  picksForMap?: ListItemPublic[];
  peopleForMap?: UnifiedSearchPersonDAO[];
  areaLabel?: string;
  data: T[];
  keyExtractor: (item: T) => string;
  renderItem?: (item: T) => ReactNode;
  /** Overrides the default single-column FlatList body (e.g. a masonry grid). Still gated by the same isPending/error/data-length states below. */
  renderBody?: (
    data: T[],
    pagination: {
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
      listFooter: ReactNode;
    },
  ) => ReactNode;
  /** Total matching results from the API; falls back to loaded `data.length` when omitted. */
  totalCount?: number;
  isLoading: boolean;
  isPending: boolean;
  isRefetching?: boolean;
  error: string | null;
  onRetry: () => void;
  emptyTitle: string;
  emptyDescription?: string;
  onLoadMore?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
}

export function SearchResultsLayout<T>({
  mode,
  resultsKind,
  listsForMap = [],
  businessesForMap = [],
  picksForMap,
  peopleForMap,
  areaLabel,
  data,
  keyExtractor,
  renderItem,
  renderBody,
  totalCount,
  isLoading,
  isPending,
  isRefetching = false,
  error,
  onRetry,
  emptyTitle,
  emptyDescription,
  onLoadMore,
  hasNextPage = false,
  isFetchingNextPage = false,
}: SearchResultsLayoutProps<T>) {
  const { t } = useTranslation();
  const isClearingSearch = useSearchChromeStore((s) => s.isClearingSearch);
  const setIsClearingSearch = useSearchChromeStore((s) => s.setIsClearingSearch);
  const committedQuery = useSearchStore((s) => s.committedQuery);
  const isFetchingResults = isLoading && !isFetchingNextPage;
  const loadingState = getSearchLoadingState({
    hasResults: data.length > 0,
    isPending,
    isFetching: isFetchingResults,
    isClearing: isClearingSearch,
  });

  // Done once the empty query is committed and its request has finished (a cached key settles at once).
  useEffect(() => {
    if (isClearingSearch && committedQuery === "" && !isPending && !isFetchingResults) {
      setIsClearingSearch(false);
    }
  }, [isClearingSearch, committedQuery, isPending, isFetchingResults, setIsClearingSearch]);
  const { height: windowHeight } = useWindowDimensions();
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false);
  const [hostSize, setHostSize] = useState({ width: 0, height: 0 });
  const [hostTop, setHostTop] = useState<number | null>(null);
  const hostRef = useRef<ViewInstance>(null);
  const listRef = useRef<FlatList<T>>(null);
  const sheetRef = useRef<SearchResultsSheetHandle>(null);
  const { visible, onScrollY, scrollToTop } = useScrollToTopControl(listRef);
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

  const resultCount = totalCount ?? data.length;
  const resultsLabel = areaLabel
    ? t("search.resultsMeta.inLocation", {
        count: resultCount,
        location: areaLabel,
      })
    : t(`search.resultsMeta.${resultsKind}`, { count: resultCount });

  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage && onLoadMore) {
      onLoadMore();
    }
  };

  const handleScrollNearEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    const { layoutMeasurement, contentOffset, contentSize } =
      event.nativeEvent;
    const distanceFromBottom =
      contentSize.height - layoutMeasurement.height - contentOffset.y;
    if (distanceFromBottom < 200) {
      handleEndReached();
    }
  };

  const listFooter = isFetchingNextPage ? <SpinLoader /> : undefined;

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
        {hostSize.width > 0 ? (
          <SearchMap
            mode={mode}
            lists={listsForMap}
            businesses={businessesForMap}
            picks={picksForMap}
            people={peopleForMap}
            areaLabel={areaLabel}
            heightRatio={1}
            mapWidth={hostSize.width}
            mapHeight={visibleMapHeight > 0 ? visibleMapHeight : undefined}
            bottomOverlayHeight={0}
            onUserInteraction={() => sheetRef.current?.collapse()}
          />
        ) : null}
      </Animated.View>

      <SearchResultsSheet
        ref={sheetRef}
        collapsedLabel={resultsLabel}
        onCollapsedChange={setIsSheetCollapsed}
        maxExpandedHeight={maxExpandedHeight}
        height={sheetHeight}
      >
        <View
          pointerEvents={isSheetCollapsed ? "none" : "auto"}
          style={styles.fill}
        >
          {loadingState === "refreshing" ? (
            <View
              pointerEvents="none"
              accessibilityRole="progressbar"
              accessibilityLabel={t("search.loading")}
              className="absolute left-0 right-0 top-0 z-10 items-center"
            >
              <View className="flex-row items-center gap-2 rounded-full bg-page px-3 py-1.5 shadow-sm dark:bg-dk-card">
                <ActivityIndicator size="small" color="#1A1714" />
                <Text className="font-geist text-xs text-gray-500 dark:text-dk-muted">
                  {t("search.loading")}
                </Text>
              </View>
            </View>
          ) : null}
          {loadingState === "initial" ? (
            <View
              style={styles.fill}
              className="items-center justify-center gap-2 py-16"
            >
              <ActivityIndicator size="large" color="#1A1714" />
              <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
                {t("search.loading")}
              </Text>
            </View>
          ) : error && data.length === 0 ? (
            <View
              style={styles.fill}
              className="items-center justify-center gap-3 px-6 py-16"
            >
              <EmptyScreen title={t("search.error")} description={error} />
              <LocalNotesButton
                label={t("search.retry")}
                onPress={onRetry}
                variant="brand"
                size="xs"
                isWidthFull={false}
              />
            </View>
          ) : (
            <View style={styles.fill}>
              {renderBody ? (
                renderBody(data, {
                  onScroll: handleScrollNearEnd,
                  listFooter,
                })
              ) : (
                <>
                  <FlatList
                    ref={listRef}
                    data={data}
                    keyExtractor={keyExtractor}
                    contentContainerClassName="gap-3 px-4 pb-28"
                    contentContainerStyle={
                      data.length === 0 ? styles.emptyContent : undefined
                    }
                    showsVerticalScrollIndicator={false}
                    scrollEnabled={!isSheetCollapsed}
                    scrollEventThrottle={16}
                    onEndReached={handleEndReached}
                    onEndReachedThreshold={0.4}
                    windowSize={7}
                    initialNumToRender={6}
                    maxToRenderPerBatch={6}
                    removeClippedSubviews={Platform.OS === "android"}
                    onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => {
                      onScrollY(event.nativeEvent.contentOffset.y);
                    }}
                    // RefreshControl blanks flex FlatLists on Android.
                    refreshControl={
                      Platform.OS === "android" ? undefined : (
                        <AppRefreshControl
                          refreshing={isRefetching}
                          onRefresh={onRetry}
                        />
                      )
                    }
                    ListFooterComponent={listFooter}
                    ListEmptyComponent={
                      <EmptyScreen
                        className="flex-1 justify-center"
                        title={emptyTitle}
                        description={
                          emptyDescription ?? t("search.empty.description")
                        }
                      />
                    }
                    renderItem={({ item }) => (
                      <View className="mb-1">{renderItem?.(item)}</View>
                    )}
                  />
                  <ScrollToTopButton visible={visible} onPress={scrollToTop} />
                </>
              )}
            </View>
          )}
        </View>
      </SearchResultsSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1, minHeight: 0, backgroundColor: "transparent" },
  fill: { flex: 1, minHeight: 0, backgroundColor: "transparent" },
  emptyContent: { flexGrow: 1, justifyContent: "center" },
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
