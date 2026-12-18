import { useEffect, useRef, type ReactNode } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useTranslation } from "react-i18next";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { SpinLoader } from "@/components/ui/SpinLoader";
import { AppRefreshControl } from "@/components/ui/AppRefreshControl";
import { ScrollToTopButton } from "@/components/ui/ScrollToTopButton";
import { useSearchSheetState } from "@/components/PageComponents/Search/SearchSheetContext";
import { SearchResultsSkeleton } from "@/components/PageComponents/Search/SearchResultsSkeleton";
import { getSearchLoadingState } from "@/utils/searchLoadingState";
import type { SearchResultsKind } from "@/utils/searchSkeleton";
import { useScrollToTopControl } from "@/hooks/useScrollToTopControl";
import { useSearchChromeStore } from "@/stores/useSearchChromeStore";
import { useSearchStore } from "@/stores/useSearchStore";

interface SearchResultsLayoutProps<T> {
  resultsKind: SearchResultsKind;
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
  isLoading: boolean;
  isPending: boolean;
  error: string | null;
  onRetry: () => void;
  emptyTitle: string;
  emptyDescription?: string;
  onLoadMore?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
}

/**
 * One tab's results body (skeleton / error / list). The map and the bottom
 * sheet are shared across tabs and live in SearchResultsStage.
 */
export function SearchResultsLayout<T>({
  resultsKind,
  data,
  keyExtractor,
  renderItem,
  renderBody,
  isLoading,
  isPending,
  error,
  onRetry,
  emptyTitle,
  emptyDescription,
  onLoadMore,
  hasNextPage = false,
  isFetchingNextPage = false,
}: SearchResultsLayoutProps<T>) {
  const { t } = useTranslation();
  const { isCollapsed: isSheetCollapsed } = useSearchSheetState();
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

  const listRef = useRef<FlatList<T>>(null);
  const { visible, onScrollY, scrollToTop } = useScrollToTopControl(listRef);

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

  if (loadingState === "initial") {
    return (
      <View style={styles.fill}>
        <SearchResultsSkeleton kind={resultsKind} />
      </View>
    );
  }

  if (error && data.length === 0) {
    return (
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
    );
  }

  return (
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
                <AppRefreshControl refreshing={false} onRefresh={onRetry} />
              )
            }
            ListFooterComponent={listFooter}
            ListEmptyComponent={
              <EmptyScreen
                className="flex-1 justify-center"
                title={emptyTitle}
                description={emptyDescription ?? t("search.empty.description")}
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
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0, backgroundColor: "transparent" },
  emptyContent: { flexGrow: 1, justifyContent: "center" },
});
