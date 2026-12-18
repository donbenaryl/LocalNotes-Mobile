import { Platform, ScrollView, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { CollectionsGrid } from "@/components/PageComponents/Collections/CollectionsGrid";
import { AppRefreshControl } from "@/components/ui/AppRefreshControl";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { SearchResultsLayout } from "@/components/PageComponents/Search/SearchResultsLayout";
import { useCollectionSearch } from "@/hooks/useCollectionSearch";
import type { CollectionDAO } from "@/http/collection-api/types";

export function SearchCollections() {
  const { t } = useTranslation();
  const {
    collections,
    isLoading,
    isPending,
    isRefetching,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useCollectionSearch();
  return (
    <SearchResultsLayout<CollectionDAO>
      resultsKind="collections"
      data={collections}
      keyExtractor={(item) => item.id}
      isLoading={isLoading}
      isPending={isPending}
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
