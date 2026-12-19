import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { ChevronDown, MapPin } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/utils/cn";
import { LocationInputModalTrigger } from "@/components/ui/LocationInputModal";
import type { Location as GeoLocation } from "@/http/list-api/types";
import { CategoryFilterModal } from "@/components/ui/CategoryFilterModal";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import {
  MatchThreshhold,
  type MatchPriorities,
} from "@/components/ui/MatchThreshhold";
import { Toggle } from "@/components/ui/Toggle";
import { VibeFilterModal } from "@/components/ui/VibeFilter";
import type { HomeContentType } from "@/utils/homePicks";
import { type MatchHistogramFilters } from "@/hooks/useMatchHistogram";

export type { HomeContentType };

export type HomeListFilter =
  | "category"
  | "personality_match"
  | "vibe"
  | "distance"
  | "newest";

interface HomeFilterHeaderProps {
  timeLabel: string;
  activeFilters: HomeListFilter[];
  onFilterChange: (filter: HomeListFilter) => void;
  matchThreshold?: number | null;
  matchPriorities?: MatchPriorities;
  onMatchApply?: (
    threshold: number | null,
    priorities: MatchPriorities
  ) => void;
  matchingCount?: number;
  selectedVibes?: string[];
  onVibesChange?: (vibes: string[]) => void;
  vibeMatchCount?: number;
  selectedCategories?: string[];
  onCategoriesChange?: (categories: string[]) => void;
  categoryMatchCount?: number;
  contentType: HomeContentType;
  onContentTypeChange: (type: HomeContentType) => void;
  /** Location / radius for the match histogram (omit when browsing all locations). */
  histogramLocation?: Pick<
    MatchHistogramFilters,
    "latitude" | "longitude" | "city" | "region" | "radiusKm"
  > | null;
}

const FILTER_OPTIONS: HomeListFilter[] = [
  "personality_match",
  "vibe",
  "category",
  "distance",
  "newest",
];

/** GET /businesses/ only filters by location, so the other chips would be no-ops. */
const BUSINESS_FILTER_OPTIONS: HomeListFilter[] = ["distance"];

const FILTER_LABEL_KEYS: Record<HomeListFilter, string> = {
  personality_match: "home.filters.personalityMatch",
  vibe: "home.filters.vibe",
  category: "home.filters.category",
  distance: "home.filters.distance",
  newest: "home.filters.newest",
};

interface SortChipProps {
  label: string;
  isActive: boolean;
  onPress: () => void;
}

interface HomeLocationFilterProps {
  cityLabel: string;
  onCitySelected: (location: GeoLocation) => void;
  onAllSelected?: () => void;
  onCurrentLocationEnabled?: () => void;
  isAllLocations?: boolean;
  isCityLoading?: boolean;
}

export function HomeLocationFilter({
  cityLabel,
  onCitySelected,
  onAllSelected,
  onCurrentLocationEnabled,
  isAllLocations = true,
  isCityLoading = false,
}: HomeLocationFilterProps) {
  if (isCityLoading) {
    return (
      <View className="flex-row items-center">
        <MapPin size={13} color="#6B7280" />
        <Skeleton className="ml-1 h-4 w-24 rounded-lg" />
        <View className="ml-0.5 opacity-55">
          <ChevronDown size={9} color="#6B7280" />
        </View>
      </View>
    );
  }

  return (
    <LocationInputModalTrigger
      cityLabel={cityLabel}
      isAllSelected={isAllLocations}
      onLocationSelected={onCitySelected}
      onAllSelected={onAllSelected}
      onCurrentLocationEnabled={onCurrentLocationEnabled}
      citiesOnly
    />
  );
}

export function HomeFilterHeader({
  timeLabel,
  activeFilters,
  onFilterChange,
  matchThreshold,
  matchPriorities,
  onMatchApply,
  matchingCount,
  selectedVibes = [],
  onVibesChange,
  vibeMatchCount,
  selectedCategories = [],
  onCategoriesChange,
  categoryMatchCount,
  contentType,
  onContentTypeChange,
  histogramLocation = null,
}: HomeFilterHeaderProps) {
  const { t } = useTranslation();
  const [isMatchModalOpen, setIsMatchModalOpen] = useState(false);
  const [isVibeModalOpen, setIsVibeModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  const histogramSurface = contentType === "picks" ? "picks" : "lists";
  const histogramFilters = useMemo(
    (): Omit<MatchHistogramFilters, "personalitySides"> => ({
      vibes: selectedVibes,
      categoryIds: selectedCategories,
      ...(histogramLocation ?? {}),
    }),
    [selectedVibes, selectedCategories, histogramLocation],
  );

  return (
    <View className="mb-1">
      <View className="mb-3.5 flex-row items-center">
        <Toggle
          fullWidth
          value={contentType}
          onChange={onContentTypeChange}
          options={[
            { value: "picks", label: t("home.contentType.picks") },
            { value: "lists", label: t("home.contentType.lists") },
            { value: "collections", label: t("home.contentType.collections") },
            { value: "businesses", label: t("home.contentType.businesses") },
          ]}
        />
      </View>

      <MatchThreshhold
        isVisible={isMatchModalOpen}
        onClose={() => setIsMatchModalOpen(false)}
        initialThreshold={matchThreshold}
        initialPriorities={matchPriorities}
        histogramSurface={histogramSurface}
        histogramFilters={histogramFilters}
        matchingCount={matchingCount}
        onApply={(threshold, priorities) => {
          onMatchApply?.(threshold, priorities);
          setIsMatchModalOpen(false);
        }}
      />

      <VibeFilterModal
        isVisible={isVibeModalOpen}
        onClose={() => setIsVibeModalOpen(false)}
        selectedVibes={selectedVibes}
        onVibesChange={(vibes) => {
          onVibesChange?.(vibes);
        }}
        matchCount={vibeMatchCount}
      />

      <CategoryFilterModal
        isVisible={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        selectedCategories={selectedCategories}
        onCategoriesChange={(categories) => {
          onCategoriesChange?.(categories);
        }}
        matchCount={categoryMatchCount}
      />
    </View>
  );
}
