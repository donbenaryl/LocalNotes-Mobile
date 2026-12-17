import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Text, View, type LayoutChangeEvent } from "react-native";
import { useRegisterSectionPullToRefresh, useRegisterSectionInfiniteScroll, useSectionPullToRefresh } from "@/components/ui/SectionPullToRefreshContext";
import { SpinLoader } from "@/components/ui/SpinLoader";
import { useTranslation } from "react-i18next";
import type { ListItemDAO, ListItemPublic, Location as GeoLocation } from "@/http/list-api/types";
import { resolveImageUrl } from "@/utils/httpHelpers";
import {
  HomeFilterHeader,
  type HomeContentType,
  type HomeListFilter,
} from "@/components/PageComponents/Home/Home/HomeFilterHeader";
import type { MatchPriorities } from "@/components/ui/MatchThreshhold";
import { HomeEditorialTitle } from "@/components/PageComponents/Home/Home/HomeEditorialTitle";
import { HomeTabSkeleton } from "@/components/PageComponents/Home/Home/HomeTabSkeleton";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import {
  BusinessCardDetailed,
  getBusinessLogoUrl,
} from "@/components/ui/BusinessCardDetailed";
import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { PageSectionTitle } from "@/components/ui/PageSectionTitle";
import { PickCard } from "@/components/PageComponents/Profile/PickCard";
import { WindowedBlock } from "@/components/ui/WindowedBlock";
import { WindowedList } from "@/components/ui/WindowedList";
import { useHomeLists } from "@/hooks/useHomeLists";
import { useHomePicks } from "@/hooks/useHomePicks";
import { useHomeBusinesses } from "@/hooks/useHomeBusinesses";
import { useDiscoverCollections } from "@/hooks/useDiscoverCollections";
import { HomeCollectionsSection } from "@/components/PageComponents/Home/Home/HomeCollectionsSection";
import type { BusinessItemDAO } from "@/http/business-api/types";
import { resolveDefaultLocationMode } from "@/utils/defaultLocationMode";
import { useHomeLocationLabel } from "@/hooks/useHomeLocationLabel";
import { useUserCoordinates } from "@/hooks/useUserCoordinates";
import {
  excludeById,
  getHomeSkeletonVariant,
  sortPicksWithImagesFirst,
} from "@/utils/homePicks";
import {
  getEditorialTimePhrase,
  getTimeOfDayLabel,
  type TimeOfDayPeriod,
} from "@/utils/time";
import { cn } from "@/utils/cn";
import type { ViewOrigin } from "@/http/types";
import { usePickModalStore } from "@/stores/usePickModalStore";
import { useListCreatedStore } from "@/stores/useListCreatedStore";
import { formatCity } from "@/utils/location";

function listHasHeroImage(list: ListItemDAO): boolean {
  if (resolveImageUrl(list.image_url)) return true;

  for (const item of list.items ?? []) {
    if (
      resolveImageUrl(item.images?.[0]?.url) ??
      resolveImageUrl(item.business?.logo)
    ) {
      return true;
    }
  }

  return false;
}

function sortListsWithImagesFirst(lists: ListItemDAO[]): ListItemDAO[] {
  return [...lists]
    .map((list, originalIndex) => ({ list, originalIndex }))
    .sort((a, b) => {
      const aHasImage = listHasHeroImage(a.list);
      const bHasImage = listHasHeroImage(b.list);
      if (aHasImage === bHasImage) return a.originalIndex - b.originalIndex;
      return aHasImage ? -1 : 1;
    })
    .map(({ list }) => list);
}

function sortBusinessesWithLogoFirst(
  businesses: BusinessItemDAO[],
): BusinessItemDAO[] {
  const withLogo: BusinessItemDAO[] = [];
  const withoutLogo: BusinessItemDAO[] = [];
  for (const business of businesses) {
    (getBusinessLogoUrl(business) ? withLogo : withoutLogo).push(business);
  }
  return [...withLogo, ...withoutLogo];
}

function HomeSection({
  title,
  children,
  className,
  onLayout,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  return (
    <View className={cn("mb-6", className)} onLayout={onLayout}>
      {title &&
        <Text className="mb-3 font-geist-bold text-lg text-ink dark:text-dk-text">
          {title}
        </Text>
      }
      <View className="gap-4">{children}</View>
    </View>
  );
}

// Stable references so WindowedList blocks can memoize across re-renders.
const getListKey = (list: ListItemDAO) => list.id;
const getBusinessKey = (business: BusinessItemDAO) => business.id;
const renderDiscoveryBusiness = (business: BusinessItemDAO) => (
  <BusinessCardDetailed business={business} viewOrigin="discovery" />
);

const PICKS_PER_BLOCK = 6;

interface PicksBlockProps {
  picks: ListItemPublic[];
  onRefresh: () => void;
  viewOrigin?: ViewOrigin;
}

/** One windowed chunk of the two-column picks grid. */
const PicksBlock = memo(
  function PicksBlock({ picks, onRefresh, viewOrigin }: PicksBlockProps) {
    const leftColumn = picks.filter((_, index) => index % 2 === 0);
    const rightColumn = picks.filter((_, index) => index % 2 === 1);

    return (
      <WindowedBlock>
        <View className="flex-row gap-3">
          <View className="flex-1 gap-3">
            {leftColumn.map((pick) => (
              <PickCard
                key={pick.id}
                data={pick}
                readOnly
                onRefresh={onRefresh}
                viewOrigin={viewOrigin}
              />
            ))}
          </View>
          <View className="flex-1 gap-3">
            {rightColumn.map((pick) => (
              <PickCard
                key={pick.id}
                data={pick}
                readOnly
                onRefresh={onRefresh}
                viewOrigin={viewOrigin}
              />
            ))}
          </View>
        </View>
      </WindowedBlock>
    );
  },
  (prev, next) =>
    prev.onRefresh === next.onRefresh &&
    prev.viewOrigin === next.viewOrigin &&
    prev.picks.length === next.picks.length &&
    prev.picks.every((pick, index) => pick === next.picks[index]),
);

function HomePicksGrid({
  picks,
  onRefresh,
  viewOrigin,
}: {
  picks: ListItemPublic[];
  onRefresh: () => void;
  viewOrigin?: ViewOrigin;
}) {
  const blocks = useMemo(() => {
    const result: ListItemPublic[][] = [];
    for (let i = 0; i < picks.length; i += PICKS_PER_BLOCK) {
      result.push(picks.slice(i, i + PICKS_PER_BLOCK));
    }
    return result;
  }, [picks]);

  return (
    <View className="gap-3">
      {blocks.map((block) => (
        <PicksBlock
          key={block[0].id}
          picks={block}
          onRefresh={onRefresh}
          viewOrigin={viewOrigin}
        />
      ))}
    </View>
  );
}

type HomeLocationMode = "auto" | "city" | "all";

export function HomeTab() {
  const { t, i18n } = useTranslation();
  const focus = useListCreatedStore((s) => s.focus);
  const clearFocus = useListCreatedStore((s) => s.clearFocus);
  const [handledToken, setHandledToken] = useState(focus?.token);
  const [contentType, setContentType] = useState<HomeContentType>(
    focus ? "lists" : "picks",
  );
  const [activeFilters, setActiveFilters] = useState<HomeListFilter[]>([]);
  const [matchThreshold, setMatchThreshold] = useState<number | null>(null);
  const [matchPriorities, setMatchPriorities] = useState<MatchPriorities>({});
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [userLocationMode, setUserLocationMode] = useState<HomeLocationMode | null>(null);
  const [manualLocation, setManualLocation] = useState<GeoLocation | null>(null);
  // Just-created pick, pinned to the top of Discover until the next refresh.
  const [pinnedPick, setPinnedPick] = useState<ListItemPublic | null>(null);
  const [scrollToDiscoverToken, setScrollToDiscoverToken] = useState(0);
  const discoverYRef = useRef<number | null>(null);
  const { scrollToY } = useSectionPullToRefresh();

  // A manual switch ends the "show my new list" request.
  const handleContentTypeChange = (type: HomeContentType) => {
    clearFocus();
    setPinnedPick(null);
    setContentType(type);
  };

  const handleFilterChange = (filter: HomeListFilter) => {
    setActiveFilters((prev) =>
      prev.includes(filter) ? prev.filter((f) => f !== filter) : [...prev, filter]
    );
  };

  const handleMatchApply = (
    threshold: number | null,
    priorities: MatchPriorities
  ) => {
    setMatchThreshold(threshold);
    setMatchPriorities(priorities);
    const isActive = threshold !== null || Object.keys(priorities).length > 0;
    setActiveFilters((prev) =>
      isActive
        ? prev.includes("personality_match") ? prev : [...prev, "personality_match"]
        : prev.filter((f) => f !== "personality_match")
    );
  };

  const handleVibesChange = (vibes: string[]) => {
    setSelectedVibes(vibes);
    setActiveFilters((prev) => {
      const withoutVibe = prev.filter((f) => f !== "vibe");
      return vibes.length > 0 ? [...withoutVibe, "vibe"] : withoutVibe;
    });
  };

  const handleCategoriesChange = (categories: string[]) => {
    setSelectedCategories(categories);
    setActiveFilters((prev) => {
      const withoutCategory = prev.filter((f) => f !== "category");
      return categories.length > 0 ? [...withoutCategory, "category"] : withoutCategory;
    });
  };

  const { cityLabel: detectedCityLabel, isLoading: isLocationLoading } = useHomeLocationLabel();
  const { coordinates: userCoordinates, isLoading: isCoordinatesLoading } =
    useUserCoordinates();

  // Until the user picks, default to home address -> device location -> "all".
  const isLocationInitializing = userLocationMode === null && isCoordinatesLoading;
  const locationMode: HomeLocationMode =
    userLocationMode ??
    (isLocationInitializing ? "all" : resolveDefaultLocationMode(userCoordinates));
  const cityLabel =
    locationMode === "all"
      ? t("home.location.all")
      : locationMode === "city" && manualLocation
        ? formatCity(manualLocation)
        : detectedCityLabel;

  const histogramLocation = useMemo(() => {
    if (locationMode === "all") return null;
    const radiusKm = activeFilters.includes("distance") ? 5 : 15;
    if (locationMode === "city" && manualLocation) {
      return {
        latitude: manualLocation.latitude,
        longitude: manualLocation.longitude,
        radiusKm,
      };
    }
    if (userCoordinates) {
      return {
        latitude: userCoordinates.latitude,
        longitude: userCoordinates.longitude,
        radiusKm,
      };
    }
    return null;
  }, [locationMode, manualLocation, userCoordinates, activeFilters]);

  const handleCitySelected = (location: GeoLocation) => {
    setUserLocationMode("city");
    setManualLocation(location);
  };

  const handleAllSelected = () => {
    setUserLocationMode("all");
    setManualLocation(null);
  };

  const {
    nearYouLists,
    forYouLists,
    discoverLists,
    isLoading: isListsLoading,
    isRefetching: isListsRefetching,
    error: listsError,
    refetch: refetchLists,
    showNearYouSection: showNearYouListsSection,
    matchingCount: listsMatchingCount,
    vibeMatchCount: listsVibeMatchCount,
    categoryMatchCount: listsCategoryMatchCount,
    fetchNextPage: fetchNextListsPage,
    hasNextPage: hasNextListsPage,
    isFetchingNextPage: isFetchingNextListsPage,
    removeList,
  } = useHomeLists({
    activeFilters,
    matchThreshold,
    matchPriorities,
    locationOverride: locationMode === "city" ? manualLocation : null,
    skipLocationFilter: locationMode === "all",
    selectedVibes,
    selectedCategories,
    enabled: contentType === "lists",
  });

  const pinnedListId = focus?.list?.id ?? null;
  const handleListDeleted = useCallback(
    (listId: ListItemDAO["id"]) => {
      removeList(listId);
      // The just-published list is pinned separately from the cached feed.
      if (listId === pinnedListId) clearFocus();
    },
    [removeList, pinnedListId, clearFocus],
  );
  const renderDiscoveryList = useCallback(
    (list: ListItemDAO) => (
      <ListCardDetailed
        list={list}
        viewOrigin="discovery"
        onDeleted={handleListDeleted}
      />
    ),
    [handleListDeleted],
  );

  const {
    forYouPicks,
    topMatchPercent,
    nearYouPicks,
    discoverPicks,
    isLoading: isPicksLoading,
    isRefetching: isPicksRefetching,
    error: picksError,
    refetch: refetchPicks,
    showNearYouSection: showNearYouPicksSection,
    matchingCount: picksMatchingCount,
    vibeMatchCount: picksVibeMatchCount,
    categoryMatchCount: picksCategoryMatchCount,
    fetchNextPage: fetchNextPicksPage,
    hasNextPage: hasNextPicksPage,
    isFetchingNextPage: isFetchingNextPicksPage,
  } = useHomePicks({
    activeFilters,
    matchThreshold,
    matchPriorities,
    locationOverride: locationMode === "city" ? manualLocation : null,
    skipLocationFilter: locationMode === "all",
    selectedVibes,
    selectedCategories,
    enabled: contentType === "picks",
  });

  const lastCreatedPick = usePickModalStore((s) => s.lastCreatedPick);
  const clearCreatedPick = usePickModalStore((s) => s.clearCreatedPick);

  useEffect(() => {
    if (!lastCreatedPick) return;
    /* eslint-disable react-hooks/set-state-in-effect -- consuming a one-shot store event */
    // The pinned pick renders outside the filtered feed, so filters and location
    // stay as they are: resetting them would cold-fetch a brand new feed and
    // remount every card (very heavy).
    clearFocus();
    setContentType("picks");
    setPinnedPick(lastCreatedPick);
    setScrollToDiscoverToken((token) => token + 1);
    clearCreatedPick();
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handle each created pick once
  }, [lastCreatedPick]);

  // A list was just published: switch an already-mounted Home to Lists.
  if (focus && focus.token !== handledToken) {
    setHandledToken(focus.token);
    setPinnedPick(null);
    setContentType("lists");
    setScrollToDiscoverToken((token) => token + 1);
  }

  // Wait for the feed to re-render (filters reset swaps the query) before measuring.
  useEffect(() => {
    if (scrollToDiscoverToken === 0) return;
    const timer = setTimeout(() => {
      scrollToY(Math.max((discoverYRef.current ?? 0) - 8, 0));
    }, 450);
    return () => clearTimeout(timer);
  }, [scrollToDiscoverToken, scrollToY]);

  const {
    businesses,
    isLoading: isBusinessesLoading,
    isRefetching: isBusinessesRefetching,
    error: businessesError,
    refetch: refetchBusinesses,
    fetchNextPage: fetchNextBusinessesPage,
    hasNextPage: hasNextBusinessesPage,
    isFetchingNextPage: isFetchingNextBusinessesPage,
  } = useHomeBusinesses({
    activeFilters,
    locationOverride: locationMode === "city" ? manualLocation : null,
    skipLocationFilter: locationMode === "all",
    enabled: contentType === "businesses",
  });

  // Public collections only (backend); same location scoping as the other Discovery feeds.
  const collectionFilters = useMemo(
    () =>
      histogramLocation
        ? {
            latitude: histogramLocation.latitude,
            longitude: histogramLocation.longitude,
            radius_km: histogramLocation.radiusKm,
          }
        : {},
    [histogramLocation],
  );
  const {
    collections: discoverCollections,
    isPending: isCollectionsLoading,
    isError: isCollectionsError,
    isRefetching: isCollectionsRefetching,
    refetch: refetchCollections,
    fetchNextPage: fetchNextCollectionsPage,
    hasNextPage: hasNextCollectionsPage,
    isFetchingNextPage: isFetchingNextCollectionsPage,
  } = useDiscoverCollections(collectionFilters, contentType === "collections");

  const byContentType = <T,>(values: Record<HomeContentType, T>): T =>
    values[contentType];

  const isLoading = byContentType({
    lists: isListsLoading,
    picks: isPicksLoading,
    collections: isCollectionsLoading,
    businesses: isBusinessesLoading,
  });
  const isRefetching = byContentType({
    lists: isListsRefetching,
    picks: isPicksRefetching,
    collections: isCollectionsRefetching,
    businesses: isBusinessesRefetching,
  });
  const error = byContentType({
    lists: listsError,
    picks: picksError,
    collections: isCollectionsError ? t("home.error") : null,
    businesses: businessesError,
  });
  const refetch = byContentType<() => Promise<unknown>>({
    lists: refetchLists,
    picks: refetchPicks,
    collections: refetchCollections,
    businesses: refetchBusinesses,
  });
  const showNearYouSection = byContentType({
    lists: showNearYouListsSection,
    picks: showNearYouPicksSection,
    collections: false,
    businesses: false,
  });
  const matchingCount =
    contentType === "picks" ? picksMatchingCount : listsMatchingCount;
  const vibeMatchCount =
    contentType === "picks" ? picksVibeMatchCount : listsVibeMatchCount;
  const categoryMatchCount =
    contentType === "picks" ? picksCategoryMatchCount : listsCategoryMatchCount;

  const fetchNextPage = byContentType<() => Promise<unknown>>({
    lists: fetchNextListsPage,
    picks: fetchNextPicksPage,
    collections: fetchNextCollectionsPage,
    businesses: fetchNextBusinessesPage,
  });
  const hasNextPage = byContentType({
    lists: hasNextListsPage,
    picks: hasNextPicksPage,
    collections: hasNextCollectionsPage,
    businesses: hasNextBusinessesPage,
  });
  const isFetchingNextPage = byContentType({
    lists: isFetchingNextListsPage,
    picks: isFetchingNextPicksPage,
    collections: isFetchingNextCollectionsPage,
    businesses: isFetchingNextBusinessesPage,
  });

  const handleLoadMore = useCallback(() => {
    void fetchNextPage();
  }, [fetchNextPage]);

  useRegisterSectionInfiniteScroll(
    "home",
    handleLoadMore,
    hasNextPage,
    isFetchingNextPage,
  );

  const handleRefresh = useCallback(() => {
    setPinnedPick(null);
    clearFocus();
    void refetch();
  }, [refetch, clearFocus]);

  useRegisterSectionPullToRefresh("home", handleRefresh, isRefetching);

  const timeLabel = useMemo(
    () =>
      getTimeOfDayLabel(
        (period: TimeOfDayPeriod) => t(`home.timeOfDay.${period}`),
        new Date(),
        i18n.language,
      ),
    [t, i18n.language],
  );

  const editorialTimePhrase = useMemo(
    () =>
      getEditorialTimePhrase(
        (period: TimeOfDayPeriod) => t(`home.editorial.timePhrase.${period}`),
        new Date(),
      ),
    [t],
  );

  const editorialCity =
    locationMode === "all"
      ? null
      : locationMode === "city" && manualLocation
        ? manualLocation.city
        : detectedCityLabel || null;

  const sortedNearYouLists = useMemo(
    () => sortListsWithImagesFirst(nearYouLists),
    [nearYouLists],
  );

  // The just-published list stays first until the next refresh.
  const pinnedList = focus?.list ?? null;
  // Kept out of the windowed list: prepending would shift every block boundary
  // and remount the whole feed.
  const sortedDiscoverLists = useMemo(
    () =>
      sortListsWithImagesFirst(
        pinnedList
          ? discoverLists.filter((list) => list.id !== pinnedList.id)
          : discoverLists,
      ),
    [discoverLists, pinnedList],
  );

  const pinnedId = pinnedPick?.id ?? null;
  const withoutPinned = useCallback(
    (picks: ListItemPublic[]) => excludeById(picks, pinnedId),
    [pinnedId],
  );

  const sortedForYouPicks = useMemo(
    () => sortPicksWithImagesFirst(withoutPinned(forYouPicks)),
    [forYouPicks, withoutPinned],
  );

  const sortedNearYouPicks = useMemo(
    () => sortPicksWithImagesFirst(withoutPinned(nearYouPicks)),
    [nearYouPicks, withoutPinned],
  );

  const sortedDiscoverPicks = useMemo(
    () => sortPicksWithImagesFirst(withoutPinned(discoverPicks)),
    [discoverPicks, withoutPinned],
  );

  const sortedBusinesses = useMemo(
    () => sortBusinessesWithLogoFirst(businesses),
    [businesses],
  );

  if (error) {
    return (
      <View className="items-center justify-center px-6 py-20">
        <Text className="mb-4 text-center font-geist text-base text-gray-600 dark:text-dk-muted">
          {t("home.error")}
        </Text>
        <LocalNotesButton
          label={t("home.retry")}
          onPress={() => void refetch()}
          variant="dark"
        />
      </View>
    );
  }

  const isEmpty = byContentType({
    lists:
      forYouLists.length === 0 &&
      !showNearYouSection &&
      discoverLists.length === 0 &&
      !pinnedList,
    picks:
      forYouPicks.length === 0 &&
      !showNearYouSection &&
      discoverPicks.length === 0 &&
      !pinnedPick,
    collections: false, // HomeCollectionsSection renders its own empty state
    businesses: businesses.length === 0,
  });

  return (
    <View className="px-4">
      {isLoading ? (
        <HomeTabSkeleton variant={getHomeSkeletonVariant(contentType)} />
      ) : (
        <>
          <HomeFilterHeader
            cityLabel={cityLabel}
            timeLabel={timeLabel}
            activeFilters={activeFilters}
            onFilterChange={handleFilterChange}
            onCitySelected={handleCitySelected}
            onAllSelected={handleAllSelected}
            onCurrentLocationEnabled={() => setUserLocationMode("auto")}
            isAllLocations={locationMode === "all"}
            isCityLoading={isLocationLoading || isLocationInitializing}
            matchThreshold={matchThreshold}
            matchPriorities={matchPriorities}
            onMatchApply={handleMatchApply}
            matchingCount={matchingCount}
            selectedVibes={selectedVibes}
            onVibesChange={handleVibesChange}
            vibeMatchCount={vibeMatchCount}
            selectedCategories={selectedCategories}
            onCategoriesChange={handleCategoriesChange}
            categoryMatchCount={categoryMatchCount}
            contentType={contentType}
            onContentTypeChange={handleContentTypeChange}
            histogramLocation={histogramLocation}
          />

          <HomeEditorialTitle
            timePhrase={editorialTimePhrase}
            city={editorialCity}
          />

          {contentType === "lists" ? (
            <>
              {/* Just comment as this might be needed in the future */}
              {/* <ForYouSection
                lists={sortedForYouLists}
                topMatchPercent={topMatchPercent}
              /> */}

              {showNearYouSection ? (
                <HomeSection title={t("home.newNearYou")}>
                  <WindowedList
                    items={sortedNearYouLists}
                    getKey={getListKey}
                    renderItem={renderDiscoveryList}
                  />
                </HomeSection>
              ) : null}

              {sortedDiscoverLists.length > 0 || pinnedList ? (
                <HomeSection
                  onLayout={(event) => {
                    discoverYRef.current = event.nativeEvent.layout.y;
                  }}
                >
                  {pinnedList ? renderDiscoveryList(pinnedList) : null}
                  <WindowedList
                    items={sortedDiscoverLists}
                    getKey={getListKey}
                    renderItem={renderDiscoveryList}
                  />
                </HomeSection>
              ) : null}

              {isFetchingNextPage ? <SpinLoader className="py-6" /> : null}
            </>
          ) : contentType === "collections" ? (
            <HomeCollectionsSection
              collections={discoverCollections}
              isFetchingNextPage={isFetchingNextPage}
            />
          ) : contentType === "businesses" ? (
            <>
              {sortedBusinesses.length > 0 ? (
                <HomeSection>
                  <WindowedList
                    items={sortedBusinesses}
                    getKey={getBusinessKey}
                    renderItem={renderDiscoveryBusiness}
                  />
                </HomeSection>
              ) : null}

              {isFetchingNextPage ? <SpinLoader className="py-6" /> : null}
            </>
          ) : (
            // Pick List Section
            <>
              {sortedForYouPicks.length > 0 ? (
                <View className="mb-6">
                  <View className="mb-2.5 flex-row items-baseline justify-between">
                    <PageSectionTitle>{t("home.forYou.eyebrow")}</PageSectionTitle>
                    {topMatchPercent != null ? (
                      <Text className="font-geist-bold text-xs text-brand dark:text-dk-text">
                        {t("home.forYou.match", { percent: topMatchPercent })}
                      </Text>
                    ) : null}
                  </View>
                  <HomePicksGrid
                    picks={sortedForYouPicks}
                    onRefresh={handleRefresh}
                    viewOrigin="discovery"
                  />
                </View>
              ) : null}

              {showNearYouSection ? (
                <HomeSection title={t("home.newNearYou")}>
                  <HomePicksGrid
                    picks={sortedNearYouPicks}
                    onRefresh={handleRefresh}
                    viewOrigin="discovery"
                  />
                </HomeSection>
              ) : null}

              {sortedDiscoverPicks.length > 0 || pinnedPick ? (
                <HomeSection
                  title={t("home.discover")}
                  onLayout={(event) => {
                    discoverYRef.current = event.nativeEvent.layout.y;
                  }}
                >
                  {pinnedPick ? (
                    <View className="flex-row gap-3">
                      <View className="flex-1">
                        <PickCard
                          data={pinnedPick}
                          readOnly
                          onRefresh={handleRefresh}
                          viewOrigin="discovery"
                        />
                      </View>
                      <View className="flex-1" />
                    </View>
                  ) : null}
                  <HomePicksGrid
                    picks={sortedDiscoverPicks}
                    onRefresh={handleRefresh}
                    viewOrigin="discovery"
                  />
                </HomeSection>
              ) : null}

              {isFetchingNextPage ? <SpinLoader className="py-6" /> : null}
            </>
          )}

          {isEmpty ? (
            <EmptyScreen
              title={byContentType({
                lists: t("home.emptyDiscover"),
                picks: t("home.emptyPicksDiscover"),
                collections: t("home.emptyCollections"),
                businesses: t("home.emptyBusinesses"),
              })}
              description={byContentType({
                lists: t("home.emptyDiscoverDescription"),
                picks: t("home.emptyPicksDiscoverDescription"),
                collections: t("home.emptyCollectionsDescription"),
                businesses: t("home.emptyBusinessesDescription"),
              })}
              className="justify-center py-20"
            />
          ) : null}
        </>
      )}
    </View>
  );
}
