import { useCallback, type ReactNode } from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { useRegisterSectionPullToRefresh } from "@/components/ui/SectionPullToRefreshContext";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { LocationPickerChip } from "@/components/ui/LocationInputModal";
import { useSelectableLocation } from "@/hooks/useSelectableLocation";
import { useSpotlightEdition } from "@/hooks/useSpotlightEdition";
import type { Location as GeoLocation } from "@/http/list-api/types";
import { SpotlightBusinessesSection } from "./SpotlightBusinessesSection";
import { SpotlightCollectionsSection } from "./SpotlightCollectionsSection";
import { SpotlightCuratorsSection } from "./SpotlightCuratorsSection";
import { SpotlightHero } from "./SpotlightHero";
import { SpotlightListsSection } from "./SpotlightListsSection";
import { SpotlightPicksSection } from "./SpotlightPicksSection";
import { SpotlightSponsoredSection } from "./SpotlightSponsoredSection";
import { SpotlightTabSkeleton } from "./SpotlightTabSkeleton";

function SpotlightLocationBar({
  cityLabel,
  isLoading,
  isAllSelected,
  onLocationSelected,
  onAllSelected,
  onCurrentLocationEnabled,
}: {
  cityLabel: string;
  isLoading: boolean;
  isAllSelected: boolean;
  onLocationSelected: (location: GeoLocation) => void;
  onAllSelected: () => void;
  onCurrentLocationEnabled: () => void;
}) {
  return (
    <View className="mb-1 flex-row items-center justify-end px-4">
      <LocationPickerChip
        cityLabel={cityLabel}
        isLoading={isLoading}
        isAllSelected={isAllSelected}
        onLocationSelected={onLocationSelected}
        onAllSelected={onAllSelected}
        onCurrentLocationEnabled={onCurrentLocationEnabled}
        citiesOnly
      />
    </View>
  );
}

function SpotlightShell({
  cityLabel,
  isLocationLoading,
  isAllSelected,
  onLocationSelected,
  onAllSelected,
  onCurrentLocationEnabled,
  children,
}: {
  cityLabel: string;
  isLocationLoading: boolean;
  isAllSelected: boolean;
  onLocationSelected: (location: GeoLocation) => void;
  onAllSelected: () => void;
  onCurrentLocationEnabled: () => void;
  children: ReactNode;
}) {
  return (
    <View>
      <SpotlightLocationBar
        cityLabel={cityLabel}
        isLoading={isLocationLoading}
        isAllSelected={isAllSelected}
        onLocationSelected={onLocationSelected}
        onAllSelected={onAllSelected}
        onCurrentLocationEnabled={onCurrentLocationEnabled}
      />
      {children}
    </View>
  );
}

export function SpotlightTab() {
  const { t } = useTranslation();
  const {
    cityLabel,
    isLoading: isLocationLoading,
    cityForQuery,
    coordinates,
    isAllSelected,
    onLocationSelected,
    onAllSelected,
    onCurrentLocationEnabled,
  } = useSelectableLocation();
  const { data, isLoading, isRefetching, error, refetch } = useSpotlightEdition(
    {
      city: cityForQuery,
      latitude: coordinates?.latitude,
      longitude: coordinates?.longitude,
    },
    !isLocationLoading,
  );

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  useRegisterSectionPullToRefresh("spotlight", handleRefresh, isRefetching);

  const shellProps = {
    cityLabel,
    isLocationLoading,
    isAllSelected,
    onLocationSelected,
    onAllSelected,
    onCurrentLocationEnabled,
  };

  if (isLoading || isLocationLoading) {
    return (
      <SpotlightShell {...shellProps}>
        <SpotlightTabSkeleton />
      </SpotlightShell>
    );
  }

  if (error) {
    return (
      <SpotlightShell {...shellProps}>
        <View className="items-center justify-center px-6 py-20">
          <Text className="mb-4 text-center font-geist text-base text-gray-600 dark:text-dk-muted">
            {t("spotlight.error")}
          </Text>
          <LocalNotesButton
            label={t("spotlight.retry")}
            onPress={() => void refetch()}
            variant="dark"
          />
        </View>
      </SpotlightShell>
    );
  }

  if (!data) {
    return (
      <SpotlightShell {...shellProps}>
        <View className="items-center justify-center px-6 py-20">
          <EmptyScreen
            title={
              cityForQuery
                ? t("spotlight.noDataForLocation", { city: cityForQuery })
                : t("spotlight.noDataForLocationFallback")
            }
            description={t("spotlight.noDataForLocationDescription")}
            className="justify-center py-20"
          />
        </View>
      </SpotlightShell>
    );
  }

  const findSection = (key: string, entityType: string) => {
    const section = data.sections.find((s) => s.section_key === key);
    return section?.items.some((item) => item.type === entityType) ? section : undefined;
  };
  const picksSection = findSection("picks", "pick");
  const listsSection = findSection("lists", "list");
  const curatorsSection = findSection("curators", "curator");
  const collectionsSection = findSection("collections", "collection");
  const businessesSection = findSection("businesses", "business");
  const hasSponsored = data.sponsored?.type === "business";

  // Number only the sections that actually render; hide counters entirely
  // when fewer than two sections are visible.
  const visibleKeys = [
    picksSection && "picks",
    listsSection && "lists",
    curatorsSection && "curators",
    collectionsSection && "collections",
    businessesSection && "businesses",
    hasSponsored && "sponsored",
  ].filter((key): key is string => Boolean(key));
  const numberFor = (key: string): string | undefined =>
    visibleKeys.length < 2 ? undefined : String(visibleKeys.indexOf(key) + 1).padStart(2, "0");

  return (
    <SpotlightShell {...shellProps}>
      <View className="px-4">
        {data.distance_km != null ? (
          <Text className="mt-1 font-geist text-sm text-gray-800 dark:text-dk-muted">
            {t("spotlight.nearbyNotice", {
              city: data.city,
              km: Math.round(data.distance_km),
            })}
          </Text>
        ) : null}
        <SpotlightHero edition={data} />
        {picksSection ? <SpotlightPicksSection section={picksSection} number={numberFor("picks")} /> : null}
        {listsSection ? <SpotlightListsSection section={listsSection} number={numberFor("lists")} /> : null}
        {curatorsSection ? <SpotlightCuratorsSection section={curatorsSection} number={numberFor("curators")} /> : null}
        {collectionsSection ? <SpotlightCollectionsSection section={collectionsSection} number={numberFor("collections")} /> : null}
        {businessesSection ? <SpotlightBusinessesSection section={businessesSection} number={numberFor("businesses")} /> : null}
        <SpotlightSponsoredSection sponsored={data.sponsored} number={numberFor("sponsored")} />
      </View>
    </SpotlightShell>
  );
}
