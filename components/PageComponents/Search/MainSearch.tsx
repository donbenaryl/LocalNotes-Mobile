import { useCallback, useEffect, useMemo, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { usePathname, useRouter, type Href } from "expo-router";
import {
  Building2,
  FolderOpen,
  LayoutGrid,
  List,
  Store,
  Users,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { type SectionPagerPage } from "@/components/ui/SectionPager";
import { SearchFilterHeader } from "@/components/PageComponents/Search/SearchFilterHeader";
import { SearchHeaderInput } from "@/components/PageComponents/Search/SearchHeaderInput";
import { SearchAll } from "@/components/PageComponents/Search/SearchAll/SearchAll";
import { SearchPicks } from "@/components/PageComponents/Search/SearchPicks/SearchPicks";
import { SearchLists } from "@/components/PageComponents/Search/SearchLists/SearchLists";
import { SearchCollections } from "@/components/PageComponents/Search/SearchCollections/SearchCollections";
import { SearchResultsStage } from "@/components/PageComponents/Search/SearchResultsStage";
import { SearchBusinesses } from "@/components/PageComponents/Search/SearchBusinesses/SearchBusinesses";
import { SearchPeople } from "@/components/PageComponents/Search/SearchPeople/SearchPeople";
import { PickDetailModal } from "@/components/PageComponents/Profile/PickDetailModal";
import {
  type SearchResultCountKind,
  useSearchChromeStore,
} from "@/stores/useSearchChromeStore";
import { useSearchStore } from "@/stores/useSearchStore";
import { useSectionRouteStore } from "@/stores/useSectionRouteStore";
import { resolveSectionTabFromPathname } from "@/utils/sectionTabSync";
import { useHomeLocationLabel } from "@/hooks/useHomeLocationLabel";
import { useInitializeSearchLocation } from "@/hooks/useInitializeSearchLocation";
import { HOME_HREF } from "@/constants/swipeNavigation";
import type {
  ListItemPublic,
  Location as GeoLocation,
} from "@/http/list-api/types";
import { formatCity } from "@/utils/location";

interface SearchTabItem extends TabItem {
  href: Href;
}

/** Sub-tab order — shared by the tab bar, the pager and the highlight index. */
const TAB_ORDER = [
  "all",
  "picks",
  "lists",
  "collections",
  "businesses",
  "people",
] as const;

function tabIndex(tabId: string): number {
  return Math.max(0, TAB_ORDER.findIndex((id) => id === tabId));
}

// Constant so `pages` does not change identity when result counts update.
const TAB_HREFS: Record<string, Href> = {
  all: "/(app)/(tabs)/search/all",
  picks: "/(app)/(tabs)/search/picks",
  lists: "/(app)/(tabs)/search/lists",
  collections: "/(app)/(tabs)/search/collections",
  businesses: "/(app)/(tabs)/search/businesses",
  people: "/(app)/(tabs)/search/people",
};

/** Stacks the chrome above the map/sheet stage so its overlays are not covered. */
const CHROME_STYLE = { zIndex: 10 } as const;

function getActiveTab(pathname: string): string {
  if (pathname.includes("/people")) return "people";
  if (pathname.includes("/businesses")) return "businesses";
  if (pathname.includes("/collections")) return "collections";
  if (pathname.includes("/lists")) return "lists";
  if (pathname.includes("/picks")) return "picks";
  return "all";
}

export default function MainSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const { isInitializing: isLocationInitializing } =
    useInitializeSearchLocation();
  // Local state, not the router — see MainHome for why navigating per tab
  // produces a second slide-in on top of the pager's own animation.
  const [activeTab, setActiveTab] = useState(() => getActiveTab(pathname));
  // The tab bar highlight lives on the UI thread so swipes move it in the same
  // frame as the page; `activeTab` commits once the page settles.
  const highlightIndex = useSharedValue(tabIndex(activeTab));
  useEffect(() => {
    highlightIndex.set(tabIndex(activeTab));
  }, [activeTab, highlightIndex]);

  // Adjusted during render (not in an effect) so a stale tab is never painted.
  const [syncedPathname, setSyncedPathname] = useState<string | null>(null);
  if (syncedPathname !== pathname) {
    setSyncedPathname(pathname);
    const tab = resolveSectionTabFromPathname({
      pathname,
      sectionSegment: "/search",
      defaultTabId: "all",
      getActiveTabFromPathname: getActiveTab,
      lastHref: useSectionRouteStore.getState().lastHrefBySection.search,
      currentActiveTab: activeTab,
    });
    if (tab) setActiveTab(tab);
  }

  // Re-tapping the active footer tab resets to the first sub-tab — see MainHome.
  const resetToken = useSectionRouteStore(
    (s) => s.sectionResetTokens.search ?? 0,
  );
  const [seenResetToken, setSeenResetToken] = useState(resetToken);
  if (seenResetToken !== resetToken) {
    setSeenResetToken(resetToken);
    setActiveTab("all");
  }

  const locationMode = useSearchStore((s) => s.locationMode);
  const setLocationMode = useSearchStore((s) => s.setLocationMode);
  const manualLocation = useSearchStore((s) => s.manualLocation);
  const setManualLocation = useSearchStore((s) => s.setManualLocation);
  const setFilterHeaderBottom = useSearchChromeStore(
    (s) => s.setFilterHeaderBottom,
  );
  const resultCounts = useSearchChromeStore((s) => s.resultCounts);
  const returnTo = useSearchChromeStore((s) => s.returnTo);
  const setReturnTo = useSearchChromeStore((s) => s.setReturnTo);

  const allResultCount =
    resultCounts.picks +
    resultCounts.lists +
    resultCounts.collections +
    resultCounts.businesses +
    resultCounts.people;
  const activeResultCount =
    activeTab === "all"
      ? allResultCount
      : resultCounts[activeTab as SearchResultCountKind];

  const { cityLabel: detectedCityLabel, isLoading: isLocationLoading } =
    useHomeLocationLabel();

  const [selectedFollowPick, setSelectedFollowPick] =
    useState<ListItemPublic | null>(null);

  const tabs: SearchTabItem[] = useMemo(
    () => [
      {
        id: "all",
        label: t("search.tabs.all"),
        stat: allResultCount,
        icon: LayoutGrid,
        href: TAB_HREFS.all,
      },
      {
        id: "picks",
        label: t("search.tabs.picks"),
        stat: resultCounts.picks,
        icon: Building2,
        href: TAB_HREFS.picks,
      },
      {
        id: "lists",
        label: t("search.tabs.lists"),
        stat: resultCounts.lists,
        icon: List,
        href: TAB_HREFS.lists,
      },
      {
        id: "collections",
        label: t("search.tabs.collections"),
        stat: resultCounts.collections,
        icon: FolderOpen,
        href: TAB_HREFS.collections,
      },
      {
        id: "businesses",
        label: t("search.tabs.businesses"),
        stat: resultCounts.businesses,
        icon: Store,
        href: TAB_HREFS.businesses,
      },
      {
        id: "people",
        label: t("search.tabs.people"),
        stat: resultCounts.people,
        icon: Users,
        href: TAB_HREFS.people,
      },
    ],
    [
      t,
      allResultCount,
      resultCounts.picks,
      resultCounts.lists,
      resultCounts.collections,
      resultCounts.businesses,
      resultCounts.people,
    ],
  );

  const handleSeeAll = useCallback((tabId: SearchResultCountKind) => {
    setActiveTab(tabId);
  }, []);

  const pages: SectionPagerPage[] = useMemo(
    () => [
      {
        id: "all",
        href: TAB_HREFS.all,
        render: () => <SearchAll onSeeAll={handleSeeAll} />,
      },
      { id: "picks", href: TAB_HREFS.picks, render: () => <SearchPicks /> },
      { id: "lists", href: TAB_HREFS.lists, render: () => <SearchLists /> },
      {
        id: "collections",
        href: TAB_HREFS.collections,
        render: () => <SearchCollections />,
      },
      {
        id: "businesses",
        href: TAB_HREFS.businesses,
        render: () => <SearchBusinesses />,
      },
      {
        id: "people",
        href: TAB_HREFS.people,
        render: () => <SearchPeople />,
      },
    ],
    [handleSeeAll],
  );

  // Stay on "all" / choose-location until default resolves so we don't flash "Unknown".
  const effectiveLocationMode =
    isLocationInitializing ? "all" : locationMode;

  const cityLabel =
    effectiveLocationMode === "all"
      ? t("home.location.all")
      : effectiveLocationMode === "city" && manualLocation
        ? formatCity(manualLocation)
        : detectedCityLabel || t("home.unknownLocation");

  // Filter header is overlaid below the tabs, so track their real height.
  const [tabsHeight, setTabsHeight] = useState(40);
  const handleTabsLayout = useCallback((e: LayoutChangeEvent) => {
    setTabsHeight(e.nativeEvent.layout.height);
  }, []);

  const handleTabChange = useCallback((tabId: string) => {
    setActiveTab(tabId);
  }, []);

  const handleCitySelected = useCallback(
    (location: GeoLocation) => {
      setManualLocation(location);
      setLocationMode("city");
    },
    [setManualLocation, setLocationMode],
  );

  const handleCurrentLocationEnabled = useCallback(() => {
    setLocationMode("auto");
  }, [setLocationMode]);

  const handleAllSelected = useCallback(() => {
    setManualLocation(null);
    setLocationMode("all");
  }, [setManualLocation, setLocationMode]);

  const handleBack = useCallback(() => {
    const destination = returnTo ?? HOME_HREF;
    setReturnTo(null);
    router.navigate(destination);
  }, [returnTo, router, setReturnTo]);

  return (
    <View className="bg-page dark:bg-dk-page" style={{ flex: 1 }}>
      {/* Above the stage so the filter header and focus dropdown overlay the map. */}
      <View className="bg-page dark:bg-dk-page" style={CHROME_STYLE}>
        <SearchHeaderInput
          onBack={handleBack}
          onOpenFollowPick={setSelectedFollowPick}
        />

        <View className="gap-3 px-4">
          <View onLayout={handleTabsLayout}>
            <Tabs
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              highlightIndex={highlightIndex}
              statBadge
            />
          </View>
          <SearchFilterHeader
            className="-mt-2 mb-3 absolute left-0 right-0 z-20"
            style={{ top: tabsHeight + 8 }}
            onMeasuredBottomChange={setFilterHeaderBottom}
            cityLabel={cityLabel}
            isAllLocations={effectiveLocationMode === "all"}
            isLocationLoading={isLocationInitializing || isLocationLoading}
            onCitySelected={handleCitySelected}
            onAllSelected={handleAllSelected}
            onCurrentLocationEnabled={handleCurrentLocationEnabled}
            matchingCount={activeResultCount}
            histogramSurface={
              activeTab === "people"
                ? "people"
                : activeTab === "lists"
                  ? "lists"
                  : "picks"
            }
            showVibeFilter={
              activeTab === "all" ||
              activeTab === "lists" ||
              activeTab === "picks"
            }
            showLocationFilter={activeTab !== "people"}
            distanceOnly={activeTab === "businesses"}
          />
        </View>
      </View>

      <SearchResultsStage
        activeTab={activeTab}
        pages={pages}
        onActiveIdChange={handleTabChange}
        highlightIndex={highlightIndex}
      />

      {selectedFollowPick ? (
        <PickDetailModal
          visible
          onClose={() => setSelectedFollowPick(null)}
          data={selectedFollowPick}
          viewOrigin="search"
        />
      ) : null}
    </View>
  );
}
