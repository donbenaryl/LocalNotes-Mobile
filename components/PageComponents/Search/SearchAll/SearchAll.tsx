import { useMemo } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { AppRefreshControl } from "@/components/ui/AppRefreshControl";
import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { PicksMasonryGrid } from "@/components/ui/PicksMasonryGrid";
import { CollectionsGrid } from "@/components/PageComponents/Collections/CollectionsGrid";
import { BusinessCardDetailed } from "@/components/ui/BusinessCardDetailed";
import { PeopleCard } from "@/components/PageComponents/People/PeopleCard";
import { SearchResultsLayout } from "@/components/PageComponents/Search/SearchResultsLayout";
import { usePicksSearch } from "@/hooks/usePicksSearch";
import { useListSearch } from "@/hooks/useListSearch";
import { useCollectionSearch } from "@/hooks/useCollectionSearch";
import { usePeopleSearch } from "@/hooks/usePeopleSearch";
import { useBusinessSearch } from "@/hooks/useBusinessSearch";
import type { SearchResultCountKind } from "@/stores/useSearchChromeStore";
import { getPreviewItems, shouldShowSeeAll } from "@/utils/searchPreview";

interface SearchAllProps {
  onSeeAll: (tabId: SearchResultCountKind) => void;
}

function SectionHeader({
  title,
  totalCount,
  onSeeAll,
}: {
  title: string;
  totalCount: number;
  onSeeAll?: () => void;
}) {
  const { t } = useTranslation();
  const showSeeAll = shouldShowSeeAll(totalCount) && onSeeAll != null;

  return (
    <View className="mb-3 flex-row items-center justify-between">
      <Text className="font-geist-semibold text-base text-ink dark:text-dk-text">
        {title}
      </Text>
      {showSeeAll ? (
        <Pressable
          onPress={onSeeAll}
          accessibilityRole="button"
          accessibilityLabel={t("search.seeAll", { count: totalCount })}
          hitSlop={8}
          className="active:opacity-70"
        >
          <Text className="font-geist-bold text-sm text-ink underline dark:text-dk-text">
            {t("search.seeAll", { count: totalCount })}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SearchAll({ onSeeAll }: SearchAllProps) {
  const { t } = useTranslation();
  const picksSearch = usePicksSearch();
  const listsSearch = useListSearch();
  const collectionsSearch = useCollectionSearch();
  const peopleSearch = usePeopleSearch();
  const businessSearch = useBusinessSearch();

  const previewPicks = useMemo(
    () => getPreviewItems(picksSearch.picks),
    [picksSearch.picks],
  );
  const previewLists = useMemo(
    () => getPreviewItems(listsSearch.lists),
    [listsSearch.lists],
  );
  const previewCollections = useMemo(
    () => getPreviewItems(collectionsSearch.collections),
    [collectionsSearch.collections],
  );
  const previewBusinesses = useMemo(
    () => getPreviewItems(businessSearch.businesses),
    [businessSearch.businesses],
  );
  const previewPeople = useMemo(
    () => getPreviewItems(peopleSearch.people),
    [peopleSearch.people],
  );

  const isPending =
    (picksSearch.isPending ||
      listsSearch.isPending ||
      collectionsSearch.isPending ||
      businessSearch.isPending ||
      peopleSearch.isPending) &&
    picksSearch.picks.length === 0 &&
    listsSearch.lists.length === 0 &&
    collectionsSearch.collections.length === 0 &&
    businessSearch.businesses.length === 0 &&
    peopleSearch.people.length === 0;

  const error =
    picksSearch.error &&
    listsSearch.error &&
    collectionsSearch.error &&
    businessSearch.error &&
    peopleSearch.error
      ? picksSearch.error
      : null;

  const hasAnyResults =
    picksSearch.picks.length > 0 ||
    listsSearch.lists.length > 0 ||
    collectionsSearch.collections.length > 0 ||
    businessSearch.businesses.length > 0 ||
    peopleSearch.people.length > 0;

  const handleRetry = () => {
    void picksSearch.refetch();
    void listsSearch.refetch();
    void collectionsSearch.refetch();
    void businessSearch.refetch();
    void peopleSearch.refetch();
  };

  // Dummy data array so SearchResultsLayout treats the sheet as non-empty when
  // any section has results (body is fully custom via renderBody).
  const layoutData = hasAnyResults ? [true] : [];

  return (
    <SearchResultsLayout<boolean>
      resultsKind="all"
      data={layoutData}
      keyExtractor={() => "all"}
      isLoading={
        picksSearch.isFetching ||
        listsSearch.isFetching ||
        collectionsSearch.isFetching ||
        businessSearch.isFetching ||
        peopleSearch.isFetching
      }
      isPending={isPending}
      error={error}
      onRetry={handleRetry}
      emptyTitle={t("search.empty.all")}
      renderBody={(_data, { listFooter }) =>
        !hasAnyResults ? (
          <EmptyScreen
            className="flex-1 justify-center"
            title={t("search.empty.all")}
            description={t("search.empty.description")}
          />
        ) : (
          <ScrollView
            style={styles.fill}
            contentContainerClassName="gap-6 px-4 pb-28"
            showsVerticalScrollIndicator={false}
            refreshControl={
              Platform.OS === "android" ? undefined : (
                <AppRefreshControl
                  refreshing={false}
                  onRefresh={handleRetry}
                />
              )
            }
          >
            {previewPeople.length > 0 ? (
              <View className="gap-3">
                <SectionHeader
                  title={t("search.tabs.people")}
                  totalCount={peopleSearch.totalCount}
                  onSeeAll={() => onSeeAll("people")}
                />
                {previewPeople.map((person) => (
                  <PeopleCard key={person.id} data={person} />
                ))}
              </View>
            ) : null}

            {previewPicks.length > 0 ? (
              <View>
                <SectionHeader
                  title={t("search.tabs.picks")}
                  totalCount={picksSearch.totalCount}
                  onSeeAll={() => onSeeAll("picks")}
                />
                <PicksMasonryGrid
                  picks={previewPicks}
                  onRefresh={() => void picksSearch.refetch()}
                />
              </View>
            ) : null}

            {previewLists.length > 0 ? (
              <View className="gap-3">
                <SectionHeader
                  title={t("search.tabs.lists")}
                  totalCount={listsSearch.totalCount}
                  onSeeAll={() => onSeeAll("lists")}
                />
                {previewLists.map((list) => (
                  <ListCardDetailed key={list.id} list={list} />
                ))}
              </View>
            ) : null}

            {previewCollections.length > 0 ? (
              <View>
                <SectionHeader
                  title={t("search.tabs.collections")}
                  totalCount={collectionsSearch.totalCount}
                  onSeeAll={() => onSeeAll("collections")}
                />
                <CollectionsGrid collections={previewCollections} />
              </View>
            ) : null}

            {previewBusinesses.length > 0 ? (
              <View className="gap-3">
                <SectionHeader
                  title={t("search.tabs.businesses")}
                  totalCount={businessSearch.totalCount}
                  onSeeAll={() => onSeeAll("businesses")}
                />
                {previewBusinesses.map((business) => (
                  <BusinessCardDetailed
                    key={business.id}
                    business={business}
                    viewOrigin="search"
                    onFollowChange={businessSearch.setFollowed}
                  />
                ))}
              </View>
            ) : null}

            {listFooter ? <View>{listFooter}</View> : null}
          </ScrollView>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
});
