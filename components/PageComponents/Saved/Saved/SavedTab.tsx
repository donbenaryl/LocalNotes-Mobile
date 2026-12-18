import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Bookmark, Building2, Package } from "lucide-react-native";
import {
  useRegisterSectionInfiniteScroll,
  useRegisterSectionPullToRefresh,
} from "@/components/ui/SectionPullToRefreshContext";
import { BusinessCardDetailed } from "@/components/ui/BusinessCardDetailed";
import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { WindowedList } from "@/components/ui/WindowedList";
import { PickCard } from "@/components/PageComponents/Profile/PickCard";
import { useProfile, useProfilePicks } from "@/hooks/useProfileList";
import { useSavedCollectionViewStore } from "@/stores/useSavedCollectionViewStore";
import { useSavedTabCollections } from "@/hooks/useSavedTabCollections";
import { CollectionsTab } from "@/components/PageComponents/Collections/CollectionsTab";
import { useSavedBusinesses } from "@/hooks/useSavedBusinesses";
import { SavedSectionState } from "@/components/PageComponents/Saved/SavedSectionState";
import { buildCountLabel } from "@/utils/savedTabLabel";
import { SavedListsPicksToggle, type SavedSubTab } from "./SavedListsPicksToggle";

type SavedList = React.ComponentProps<typeof ListCardDetailed>["list"];
type SavedBusiness = React.ComponentProps<typeof BusinessCardDetailed>["business"];

// Stable references so WindowedList blocks can memoize.
const getSavedListKey = (list: SavedList) => list.id;
const renderSavedList = (list: SavedList) => <ListCardDetailed list={list} />;
const getSavedBusinessKey = (business: SavedBusiness) => business.id;
const renderSavedBusiness = (business: SavedBusiness) => (
  <BusinessCardDetailed business={business} />
);

export function SavedTab() {
  const { t } = useTranslation();
  const [subTab, setSubTab] = useState<SavedSubTab>("collections");
  const openCollection = useSavedCollectionViewStore((s) => s.open);

  const {
    collections,
    isPending: collectionsPending,
    isError: collectionsError,
    isRefetching: collectionsRefetching,
    refetch: refetchCollections,
    fetchNextPage: fetchNextCollectionsPage,
    hasNextPage: hasNextCollectionsPage,
    isFetchingNextPage: isFetchingNextCollectionsPage,
  } = useSavedTabCollections({ enabled: subTab === "collections" });

  const {
    list: savedLists,
    isPending: listsPending,
    isError: listsError,
    isRefetching: listsRefetching,
    refetch: refetchLists,
  } = useProfile({ category: "saved", dto: { status: "" } });

  const {
    picks: savedPicks,
    isPending: picksPending,
    isError: picksError,
    isRefetching: picksRefetching,
    refetch: refetchPicks,
  } = useProfilePicks("Favorites only");

  const {
    businesses: savedBusinesses,
    isPending: businessesPending,
    isError: businessesError,
    isRefetching: businessesRefetching,
    refetch: refetchBusinesses,
    fetchNextPage: fetchNextBusinessesPage,
    hasNextPage: hasNextBusinessesPage,
    isFetchingNextPage: isFetchingNextBusinessesPage,
  } = useSavedBusinesses();

  const { leftColumn, rightColumn } = useMemo(() => {
    const left = savedPicks.filter((_, index) => index % 2 === 0);
    const right = savedPicks.filter((_, index) => index % 2 === 1);
    return { leftColumn: left, rightColumn: right };
  }, [savedPicks]);

  const collectionsLabel = buildCountLabel(
    t("saved.saved.collectionsLabel"),
    collections.length,
    collectionsPending,
  );
  const listsLabel = buildCountLabel(
    t("saved.saved.listsLabel"),
    savedLists.length,
    listsPending,
  );
  const picksLabel = buildCountLabel(
    t("saved.saved.picksLabel"),
    savedPicks.length,
    picksPending,
  );
  const businessesLabel = buildCountLabel(
    t("saved.saved.businessesLabel"),
    savedBusinesses.length,
    businessesPending,
  );

  const isRefetching =
    subTab === "collections"
      ? collectionsRefetching
      : subTab === "lists"
        ? listsRefetching
        : subTab === "picks"
          ? picksRefetching
          : businessesRefetching;
  const handleRefresh = useCallback(() => {
    if (subTab === "collections") {
      void refetchCollections();
    } else if (subTab === "lists") {
      void refetchLists();
    } else if (subTab === "picks") {
      void refetchPicks();
    } else {
      void refetchBusinesses();
    }
  }, [subTab, refetchCollections, refetchLists, refetchPicks, refetchBusinesses]);

  useRegisterSectionPullToRefresh("saved", handleRefresh, isRefetching);

  const handleLoadMore = useCallback(() => {
    if (subTab === "collections") {
      void fetchNextCollectionsPage();
    } else {
      void fetchNextBusinessesPage();
    }
  }, [subTab, fetchNextCollectionsPage, fetchNextBusinessesPage]);

  useRegisterSectionInfiniteScroll(
    "saved",
    handleLoadMore,
    subTab === "collections"
      ? hasNextCollectionsPage
      : subTab === "businesses" && hasNextBusinessesPage,
    subTab === "collections"
      ? isFetchingNextCollectionsPage
      : isFetchingNextBusinessesPage,
  );

  return (
    <View className="px-4">
      <SavedListsPicksToggle
        activeTab={subTab}
        onChange={setSubTab}
        collectionsLabel={collectionsLabel}
        listsLabel={listsLabel}
        picksLabel={picksLabel}
        businessesLabel={businessesLabel}
      />

      {subTab === "collections" ? (
        <CollectionsTab
          collections={collections}
          isPending={collectionsPending}
          isError={collectionsError}
          onRetry={() => void refetchCollections()}
          onOpenCollection={openCollection}
        />
      ) : subTab === "lists" ? (
        <SavedSectionState
          isPending={listsPending}
          isError={listsError}
          isEmpty={savedLists.length === 0}
          onRetry={() => void refetchLists()}
          emptyIcon={<Bookmark size={40} color="#D1D5DB" />}
          emptyTitle={t("saved.saved.emptyListsTitle")}
          emptyDescription={t("saved.saved.emptyListsDescription")}
        >
          <WindowedList
            items={savedLists}
            getKey={getSavedListKey}
            renderItem={renderSavedList}
          />
        </SavedSectionState>
      ) : subTab === "businesses" ? (
        <SavedSectionState
          isPending={businessesPending}
          isError={businessesError}
          isEmpty={savedBusinesses.length === 0}
          onRetry={() => void refetchBusinesses()}
          emptyIcon={<Building2 size={40} color="#D1D5DB" />}
          emptyTitle={t("saved.saved.emptyBusinessesTitle")}
          emptyDescription={t("saved.saved.emptyBusinessesDescription")}
        >
          <WindowedList
            items={savedBusinesses}
            getKey={getSavedBusinessKey}
            renderItem={renderSavedBusiness}
          />
        </SavedSectionState>
      ) : (
        <SavedSectionState
          isPending={picksPending}
          isError={picksError}
          isEmpty={savedPicks.length === 0}
          onRetry={() => void refetchPicks()}
          emptyIcon={<Package size={40} color="#D1D5DB" />}
          emptyTitle={t("saved.saved.emptyPicksTitle")}
          emptyDescription={t("saved.saved.emptyPicksDescription")}
        >
          <View className="flex-row gap-3">
            <View className="flex-1 gap-3">
              {leftColumn.map((pick) => (
                <PickCard
                  key={pick.id}
                  data={pick}
                  onRefresh={() => void refetchPicks()}
                />
              ))}
            </View>
            <View className="flex-1 gap-3">
              {rightColumn.map((pick) => (
                <PickCard
                  key={pick.id}
                  data={pick}
                  onRefresh={() => void refetchPicks()}
                />
              ))}
            </View>
          </View>
        </SavedSectionState>
      )}
    </View>
  );
}
