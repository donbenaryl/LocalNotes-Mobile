import { Platform, ScrollView, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { CollectionsGrid } from "@/components/PageComponents/Collections/CollectionsGrid";
import { AppRefreshControl } from "@/components/ui/AppRefreshControl";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { SearchResultsLayout } from "@/components/PageComponents/Search/SearchResultsLayout";
import { useCollectionSearch } from "@/hooks/useCollectionSearch";
import { useSearchStore } from "@/stores/useSearchStore";
import { useHomeLocationLabel } from "@/hooks/useHomeLocationLabel";
import { formatCity } from "@/utils/location";
import type { CollectionDAO } from "@/http/collection-api/types";

export function SearchCollections() {
  const { t } = useTranslation();
  const {
    collections,
    totalCount,
    isLoading,
    isPending,
    isRefetching,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useCollectionSearch();
  const locationMode = useSearchStore((s) => s.locationMode);
  const manualLocation = useSearchStore((s) => s.manualLocation);
  const { cityLabel: detectedCityLabel } = useHomeLocationLabel();

  const areaLabel =
    locationMode === "all"
      ? undefined
      : locationMode === "city" && manualLocation
        ? formatCity(manualLocation)
        : detectedCityLabel || undefined;

  return (
    <SearchResultsLayout<CollectionDAO>
      mode="lists"
      resultsKind="collections"
      areaLabel={areaLabel}
      data={collections}
      keyExtractor={(item) => item.id}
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
      emptyTitle={t("search.empty.collections")}
      renderBody={(data, { onScroll, listFooter }) =>
        data.length === 0 ? (
          <EmptyScreen
            className="flex-1 justify-center"
            title={t("search.empty.collections")}
            description={t("search.empty.description")}
          />
        ) : (
          <ScrollView
            style={styles.fill}
            contentContainerClassName="gap-4 px-4 pb-28"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={onScroll}
            refreshControl={
              Platform.OS === "android" ? undefined : (
                <AppRefreshControl
                  refreshing={isRefetching}
                  onRefresh={() => void refetch()}
                />
              )
            }
          >
            <CollectionsGrid collections={data} />
            {listFooter}
          </ScrollView>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
});
