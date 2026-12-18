import { useCallback, useRef, useState, type ReactNode } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useTranslation } from "react-i18next";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { AppRefreshControl } from "@/components/ui/AppRefreshControl";
import { PicksMasonryGrid } from "@/components/ui/PicksMasonryGrid";
import { SearchResultsLayout } from "@/components/PageComponents/Search/SearchResultsLayout";
import { usePicksSearch } from "@/hooks/usePicksSearch";
import {
  createFeedViewportStore,
  FeedViewportContext,
} from "@/stores/useFeedViewportStore";
import { useFeedViewportPublisher } from "@/hooks/useFeedViewportPublisher";
import { FEED_SCROLL_STEP_PX } from "@/utils/feedWindow";
import { useSearchStore } from "@/stores/useSearchStore";
import { useHomeLocationLabel } from "@/hooks/useHomeLocationLabel";
import type { ListItemPublic } from "@/http/list-api/types";
import { formatCity } from "@/utils/location";

interface SearchPicksBodyProps {
  picks: ListItemPublic[];
  isRefetching: boolean;
  onRefresh: () => void;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  listFooter: ReactNode;
}

/** Scroll body with its own feed-viewport scope so windowed cards track this ScrollView. */
function SearchPicksBody({
  picks,
  isRefetching,
  onRefresh,
  onScroll,
  listFooter,
}: SearchPicksBodyProps) {
  const [viewportStore] = useState(createFeedViewportStore);
  const { publishScrollY, onContentSizeChange, onLayout } =
    useFeedViewportPublisher(viewportStore);
  const lastPublishedYRef = useRef(0);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      onScroll(event);
      const y = event.nativeEvent.contentOffset.y;
      if (Math.abs(y - lastPublishedYRef.current) >= FEED_SCROLL_STEP_PX) {
        lastPublishedYRef.current = y;
        publishScrollY(y);
      }
    },
    [onScroll, publishScrollY],
  );

  return (
    <FeedViewportContext.Provider value={viewportStore}>
      <ScrollView
        style={styles.fill}
        contentContainerClassName="px-4 pb-28"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onLayout={onLayout}
        onContentSizeChange={onContentSizeChange}
        // RefreshControl blanks flex ScrollViews on Android.
        refreshControl={
          Platform.OS === "android" ? undefined : (
            <AppRefreshControl refreshing={isRefetching} onRefresh={onRefresh} />
          )
        }
      >
        <PicksMasonryGrid picks={picks} onRefresh={onRefresh} windowed />
        {listFooter ? <View>{listFooter}</View> : null}
      </ScrollView>
    </FeedViewportContext.Provider>
  );
}

export function SearchPicks() {
  const { t } = useTranslation();
  const {
    picks,
    totalCount,
    isLoading,
    isPending,
    isRefetching,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = usePicksSearch();
  const locationMode = useSearchStore((s) => s.locationMode);
  const manualLocation = useSearchStore((s) => s.manualLocation);
  const { cityLabel: detectedCityLabel } = useHomeLocationLabel();

  const areaLabel =
    locationMode === "all"
      ? undefined
      : locationMode === "city" && manualLocation
        ? formatCity(manualLocation)
        : detectedCityLabel || undefined;

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  return (
    <SearchResultsLayout<ListItemPublic>
      mode="lists"
      resultsKind="picks"
      picksForMap={picks}
      areaLabel={areaLabel}
      data={picks}
      keyExtractor={(item) => item.id}
      renderBody={(data, { onScroll, listFooter }) =>
        data.length === 0 ? (
          <EmptyScreen
            className="flex-1 justify-center"
            title={t("search.empty.picks")}
            description={t("search.empty.description")}
          />
        ) : (
          <SearchPicksBody
            picks={data}
            isRefetching={isRefetching}
            onRefresh={handleRefresh}
            onScroll={onScroll}
            listFooter={listFooter}
          />
        )
      }
      totalCount={totalCount}
      isLoading={isLoading}
      isPending={isPending}
      isRefetching={isRefetching}
      error={error}
      onRetry={() => {
        void refetch();
      }}
      onLoadMore={() => {
        void fetchNextPage();
      }}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      emptyTitle={t("search.empty.picks")}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
});
