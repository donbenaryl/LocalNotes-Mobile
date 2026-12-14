import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { formatLocationLabel } from "@/components/ui/LocationInputModal";
import { useHomeLocationLabel } from "@/hooks/useHomeLocationLabel";
import {
  useUserCoordinates,
  type UserCoordinates,
} from "@/hooks/useUserCoordinates";
import type { Location as GeoLocation } from "@/http/list-api/types";
import {
  resolveDefaultLocationMode,
  type DefaultLocationMode,
} from "@/utils/defaultLocationMode";

export type SelectableCoordinates = Pick<
  UserCoordinates,
  "latitude" | "longitude" | "city" | "region"
>;

interface UseSelectableLocationResult {
  cityLabel: string;
  isLoading: boolean;
  coordinates: SelectableCoordinates | null;
  cityForQuery: string | undefined;
  isAllSelected: boolean;
  onLocationSelected: (location: GeoLocation) => void;
  onAllSelected: () => void;
  onCurrentLocationEnabled: () => void;
}

export function useSelectableLocation(): UseSelectableLocationResult {
  const { t } = useTranslation();
  const { cityLabel: detectedCityLabel, isLoading } = useHomeLocationLabel();
  const { coordinates: userCoordinates, isLoading: coordinatesLoading } =
    useUserCoordinates();
  // null until the user picks; then the default (home -> device -> "all") applies.
  const [choice, setChoice] = useState<
    { mode: "city"; location: GeoLocation } | { mode: "all" } | { mode: "auto" } | null
  >(null);

  const isResolving = !choice && (coordinatesLoading || isLoading);
  const mode: DefaultLocationMode =
    choice?.mode ?? (isResolving ? "all" : resolveDefaultLocationMode(userCoordinates));

  const handleLocationSelected = useCallback((location: GeoLocation) => {
    setChoice({ mode: "city", location });
  }, []);

  const handleCurrentLocationEnabled = useCallback(() => {
    setChoice({ mode: "auto" });
  }, []);

  const handleAllSelected = useCallback(() => {
    setChoice({ mode: "all" });
  }, []);

  const unknownLabel = t("home.unknownLocation");

  const isAllSelected = mode === "all";
  const activeManual = choice?.mode === "city" ? choice.location : null;

  const cityLabel = activeManual
    ? formatLocationLabel(activeManual)
    : detectedCityLabel;

  const coordinates = useMemo((): SelectableCoordinates | null => {
    if (isAllSelected) return null;
    if (activeManual) {
      return {
        latitude: activeManual.latitude,
        longitude: activeManual.longitude,
        city: activeManual.city?.trim() || undefined,
        region: activeManual.region?.trim() || undefined,
      };
    }
    if (!userCoordinates) return null;
    return {
      latitude: userCoordinates.latitude,
      longitude: userCoordinates.longitude,
      city: userCoordinates.city,
      region: userCoordinates.region,
    };
  }, [isAllSelected, activeManual, userCoordinates]);

  const cityForQuery = useMemo(() => {
    if (isAllSelected) return undefined;
    const pickedCity = activeManual?.city?.trim();
    if (pickedCity) return pickedCity;

    const detected = detectedCityLabel.trim();
    if (!detected || detected === unknownLabel) return undefined;
    return detected;
  }, [isAllSelected, activeManual, detectedCityLabel, unknownLabel]);

  return {
    cityLabel,
    isLoading: isResolving,
    coordinates,
    cityForQuery,
    isAllSelected,
    onLocationSelected: handleLocationSelected,
    onAllSelected: handleAllSelected,
    onCurrentLocationEnabled: handleCurrentLocationEnabled,
  };
}
