import {
  type ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  memo,
  useRef,
  useState,
} from "react";
import {
  type LayoutChangeEvent,
  Pressable,
  ScrollView,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { SlidersHorizontal } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { LocationInputModalTrigger } from "@/components/ui/LocationInputModal";
import { AdvancedSearchSheet } from "@/components/PageComponents/Search/AdvancedSearchSheet";
import type { Location as GeoLocation } from "@/http/list-api/types";
import { type MatchHistogramSurface } from "@/hooks/useMatchHistogram";
import { useEffectiveSearchLocation } from "@/hooks/useEffectiveSearchLocation";
import { useSearchStore } from "@/stores/useSearchStore";
import { countActiveAdvancedFilters } from "@/utils/searchAdvancedFilters";
import { runAfterInteractions } from "@/utils/runAfterInteractions";

const DEFAULT_RADIUS_KM = 15;

interface SearchFilterHeaderProps {
  cityLabel: string;
  isAllLocations?: boolean;
  isLocationLoading?: boolean;
  onCitySelected: (location: GeoLocation) => void;
  onAllSelected?: () => void;
  onCurrentLocationEnabled?: () => void;
  /** Fallback result count shown in the Filters sheet footer. */
  matchingCount?: number;
  /** Active search tab that owns the match sheet histogram. */
  histogramSurface?: MatchHistogramSurface;
  /** Vibes apply to picks and lists only; hidden on the People tab. */
  showVibeFilter?: boolean;
  /** Location and distance do not apply to the People tab. */
  showLocationFilter?: boolean;
  /** Business search only filters by location, so the sheet offers distance alone. */
  distanceOnly?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
  onMeasuredBottomChange?: (bottom: number) => void;
}

export const SearchFilterHeader = memo(function SearchFilterHeader({
  cityLabel,
  isAllLocations = true,
  isLocationLoading = false,
  onCitySelected,
  onAllSelected,
  onCurrentLocationEnabled,
  matchingCount,
  histogramSurface = "lists",
  showVibeFilter = true,
  showLocationFilter = true,
  distanceOnly = false,
  className = "",
  style,
  onMeasuredBottomChange,
}: SearchFilterHeaderProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const containerRef = useRef<ComponentRef<typeof View>>(null);
  const rafRef = useRef<number | null>(null);
  const interactionHandleRef = useRef<{ cancel: () => void } | null>(null);
  const anyModalOpen = isAdvancedOpen;
  const anyModalOpenRef = useRef(anyModalOpen);
  useEffect(() => {
    anyModalOpenRef.current = anyModalOpen;
  }, [anyModalOpen]);

  const committedQuery = useSearchStore((s) => s.committedQuery);
  const selectedVibes = useSearchStore((s) => s.selectedVibes);
  const matchThreshold = useSearchStore((s) => s.matchThreshold);
  const matchPriorities = useSearchStore((s) => s.matchPriorities);
  const distanceMiles = useSearchStore((s) => s.distanceMiles);
  const selectedCategories = useSearchStore((s) => s.selectedCategories);
  const followingOnly = useSearchStore((s) => s.followingOnly);
  const sort = useSearchStore((s) => s.sort);
  const coordinates = useEffectiveSearchLocation();

  const advancedActiveCount = countActiveAdvancedFilters(
    distanceOnly
      ? {
          distanceMiles,
          selectedCategories: [],
          followingOnly: false,
          sort: "best",
        }
      : {
          selectedVibes: showVibeFilter ? selectedVibes : [],
          matchThreshold,
          matchPriorities,
          distanceMiles: showLocationFilter ? distanceMiles : null,
          selectedCategories,
          followingOnly,
          sort,
        },
  );

  const histogramFilters = useMemo(() => {
    const locationFilters = (() => {
      // People search is not location-scoped.
      if (!coordinates || histogramSurface === "people") return {};

      // Lists/picks search only send lat/lng radius — omit city/region so the
      // histogram pool matches the feed (city params would win on the backend).
      return {
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        radiusKm: DEFAULT_RADIUS_KM,
      };
    })();

    return {
      query: committedQuery || undefined,
      vibes: selectedVibes,
      ...locationFilters,
    };
  }, [committedQuery, selectedVibes, coordinates, histogramSurface]);

  const cancelPendingMeasure = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    interactionHandleRef.current?.cancel();
    interactionHandleRef.current = null;
  }, []);

  const reportMeasuredBottom = useCallback(() => {
    if (!onMeasuredBottomChange || anyModalOpenRef.current) return;
    const node = containerRef.current;
    if (!node) return;

    node.measureInWindow((_x, y, _width, height) => {
      // Modal may have opened (or the view detached) before the native callback.
      if (!containerRef.current || anyModalOpenRef.current) return;
      onMeasuredBottomChange(y + height);
    });
  }, [onMeasuredBottomChange]);

  const scheduleMeasure = useCallback(() => {
    if (!onMeasuredBottomChange || anyModalOpenRef.current) return;

    cancelPendingMeasure();
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      reportMeasuredBottom();
    });
  }, [cancelPendingMeasure, onMeasuredBottomChange, reportMeasuredBottom]);

  const handleLayout = useCallback(
    (_event: LayoutChangeEvent) => {
      scheduleMeasure();
    },
    [scheduleMeasure],
  );

  // Remeasure after filter modals finish dismissing so sheet height stays correct
  // without racing Fabric teardown of the native modal hierarchy.
  useEffect(() => {
    if (anyModalOpen) {
      cancelPendingMeasure();
      return;
    }
    if (!onMeasuredBottomChange) return;

    cancelPendingMeasure();
    interactionHandleRef.current = runAfterInteractions(() => {
      interactionHandleRef.current = null;
      reportMeasuredBottom();
    });

    return () => {
      cancelPendingMeasure();
    };
  }, [
    anyModalOpen,
    cancelPendingMeasure,
    onMeasuredBottomChange,
    reportMeasuredBottom,
  ]);

  useEffect(() => {
    return () => {
      cancelPendingMeasure();
    };
  }, [cancelPendingMeasure]);

  const iconColor = colorScheme === "dark" ? "#F5F1E8" : "#1A1714";

  return (
    <View
      ref={containerRef}
      collapsable={false}
      onLayout={handleLayout}
      style={style}
      className={`gap-3 px-4 pt-3 ${className}`}
    >
      <View className="w-full flex-row items-center gap-1.5">
        {showLocationFilter ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 1, flexShrink: 1 }}
            contentContainerClassName="flex-row items-center gap-1.5 pr-1"
          >
            <LocationInputModalTrigger
              cityLabel={cityLabel}
              isLoading={isLocationLoading}
              isAllSelected={isAllLocations}
              onLocationSelected={onCitySelected}
              onAllSelected={onAllSelected}
              onCurrentLocationEnabled={onCurrentLocationEnabled}
              citiesOnly
            />
          </ScrollView>
        ) : (
          <View style={{ flexGrow: 1, flexShrink: 1 }} />
        )}

        <Pressable
          onPress={() => setIsAdvancedOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={
            advancedActiveCount > 0
              ? t("search.filters.advancedA11yActive", {
                  count: advancedActiveCount,
                })
              : t("search.filters.advancedA11y")
          }
          className={`relative h-9 shrink-0 flex-row items-center gap-2 rounded-full px-4 cursor-pointer ${
            advancedActiveCount > 0
              ? "bg-brand/10 dark:bg-dk-elevated"
              : "bg-soft dark:bg-dk-card"
          }`}
        >
          <SlidersHorizontal size={16} color={iconColor} />
          <Text className="font-geist-medium text-sm text-ink dark:text-dk-text">
            {t("search.filters.title")}
          </Text>
          {advancedActiveCount > 0 ? (
            <View className="min-w-[18px] items-center rounded-full bg-brand px-1 dark:bg-gray-100">
              <Text className="font-geist-bold text-[11px] text-white dark:text-ink">
                {advancedActiveCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <AdvancedSearchSheet
        isVisible={isAdvancedOpen}
        onClose={() => setIsAdvancedOpen(false)}
        matchingCount={matchingCount}
        histogramSurface={histogramSurface}
        histogramFilters={histogramFilters}
        showVibeFilter={showVibeFilter}
        showDistanceFilter={showLocationFilter}
        distanceOnly={distanceOnly}
      />
    </View>
  );
});
