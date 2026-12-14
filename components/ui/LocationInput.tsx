import { useEffect, useRef, useState } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import { TouchableOpacity } from "react-native-gesture-handler";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { PageLoader } from "@/components/ui/PageLoader";
import { MapPin, Search, X } from "lucide-react-native";
import * as Location from "expo-location";
import {
  reverseGeocodeMapboxPlace,
  searchMapboxCities,
  type CitySuggestion,
} from "@/utils/mapboxCities";
import type { Location as GeoLocation } from "@/http/list-api/types";
import placesService from "@/http/places-api/places.service";
import type {
  PlaceAutocompleteSuggestionDAO,
  PlaceDetailsDAO,
} from "@/http/places-api/types";
import { TextInput } from "@/components/ui/TextInput";
import { Target } from "lucide-react-native/icons";
import { useAccountSettingsStore } from "@/stores/useAccountSettingsStore";

interface LocationInputProps {
  onLocationSelected: (location: GeoLocation) => void;
  onQueryChange?: (query: string) => void;
  placeholder?: string;
  defaultValue?: string;
  containerClassName?: string;
  /** Use gesture-handler touchables — required for reliable taps inside RN Modal */
  inModal?: boolean;
  /** Reveal street address + postal code fields — only for editing a saved home address */
  showAddressFields?: boolean;
  /** Prefills the search text and, when showAddressFields is true, the address detail fields */
  initialLocation?: GeoLocation | null;
  /**
   * When true (default), autocomplete sends device lat/lng as Google locationBias.
   * Set false for city/filter pickers so far-away places are not deprioritized.
   */
  biasToUserLocation?: boolean;
  /**
   * City-only search via Mapbox (types=place) instead of Google Places autocomplete.
   * Cheaper and returns no addresses/POIs. Selection needs no details request.
   */
  citiesOnly?: boolean;
}

/** DB `street_address` is CharField(max_length=255). */
const STREET_ADDRESS_MAX_LENGTH = 255;

function truncateStreetAddress(value: string): string {
  return value.length > STREET_ADDRESS_MAX_LENGTH
    ? value.slice(0, STREET_ADDRESS_MAX_LENGTH)
    : value;
}

function formatLocationLabel(location: GeoLocation): string {
  // street_address holds the complete address when set from Google Places.
  if (location.street_address?.trim()) {
    return location.street_address.trim();
  }

  return location.region
    ? `${location.city}, ${location.region}`
    : location.city;
}

function formatGooglePlaceLabel(place: PlaceDetailsDAO): string {
  if (place.formatted_address?.trim()) return place.formatted_address.trim();
  if (place.name?.trim() && place.city.trim()) {
    return `${place.name.trim()}, ${place.city.trim()}`;
  }
  return formatLocationLabel(place);
}

function buildSessionToken(): string {
  // Places API requires a URL/filename-safe token of at most 36 ASCII chars (UUID recommended).
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function LocationInput({
  onLocationSelected,
  onQueryChange,
  placeholder = "Search a place or address",
  defaultValue = "",
  containerClassName = "",
  inModal = false,
  showAddressFields = false,
  initialLocation = null,
  biasToUserLocation = true,
  citiesOnly = false,
}: LocationInputProps) {
  const initialQuery = initialLocation
    ? formatLocationLabel(initialLocation)
    : defaultValue;
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<PlaceAutocompleteSuggestionDAO[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGeolocating, setIsGeolocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const { t } = useTranslation();
  const [coreLocation, setCoreLocation] = useState<GeoLocation | null>(initialLocation);
  const [streetAddress, setStreetAddress] = useState(initialLocation?.street_address ?? "");
  const [postalCode, setPostalCode] = useState(initialLocation?.postal_code ?? "");
  const fetchGenerationRef = useRef(0);
  const citySuggestionsRef = useRef<Map<string, CitySuggestion>>(new Map());
  const sessionTokenRef = useRef<string | null>(null);
  const locationBiasRef = useRef<{ latitude: number; longitude: number } | null>(null);
  // When set, `query` was committed via selection/default — never geocode it until the user edits.
  const committedQueryRef = useRef<string | null>(
    initialQuery.length >= 2 ? initialQuery : null,
  );
  const isProgrammaticUpdateRef = useRef(false);
  const usePreciseLocation = useAccountSettingsStore((s) => s.privacy.usePreciseLocation);
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? "#F7F3EC" : "#1A1714";

  const isCommittedQuery = (value: string) =>
    committedQueryRef.current !== null && value === committedQueryRef.current;

  const resetSessionToken = () => {
    sessionTokenRef.current = null;
  };

  const ensureSessionToken = () => {
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = buildSessionToken();
    }
    return sessionTokenRef.current;
  };

  const applyProgrammaticQuery = (text: string, commit: boolean) => {
    isProgrammaticUpdateRef.current = true;
    committedQueryRef.current = commit && text.length >= 2 ? text : null;
    setQuery(text);
    queueMicrotask(() => {
      isProgrammaticUpdateRef.current = false;
    });
  };

  useEffect(() => {
    if (initialLocation) return;
    applyProgrammaticQuery(defaultValue, defaultValue.length >= 2);
  }, [defaultValue, initialLocation]);

  useEffect(() => {
    if (!initialLocation) return;
    setCoreLocation(initialLocation);
    setStreetAddress(initialLocation.street_address ?? "");
    setPostalCode(initialLocation.postal_code ?? "");
    applyProgrammaticQuery(formatLocationLabel(initialLocation), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLocation]);

  useEffect(() => {
    if (isCommittedQuery(query)) {
      setIsLoading(false);
      return;
    }

    if (query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      if (isCommittedQuery(query)) return;

      setIsLoading(true);
      const generation = ++fetchGenerationRef.current;

      void (async () => {
        try {
          if (citiesOnly) {
            const cities = await searchMapboxCities(query);
            if (generation !== fetchGenerationRef.current) return;
            citySuggestionsRef.current = new Map(cities.map((c) => [c.id, c]));
            setSuggestions(
              cities.map((c) => ({
                place_id: c.id,
                primary_text: c.primaryText,
                secondary_text: c.secondaryText,
              })),
            );
            return;
          }

          let latitude: number | undefined;
          let longitude: number | undefined;

          if (biasToUserLocation) {
            const permissions = await Location.getForegroundPermissionsAsync();

            if (permissions.status === "granted") {
              const lastKnown = await Location.getLastKnownPositionAsync();
              if (lastKnown?.coords) {
                latitude = lastKnown.coords.latitude;
                longitude = lastKnown.coords.longitude;
              } else if (locationBiasRef.current) {
                latitude = locationBiasRef.current.latitude;
                longitude = locationBiasRef.current.longitude;
              }

              if (latitude === undefined || longitude === undefined) {
                const current = await Location.getCurrentPositionAsync({
                  accuracy: usePreciseLocation
                    ? Location.Accuracy.Balanced
                    : Location.Accuracy.Low,
                });
                latitude = current.coords.latitude;
                longitude = current.coords.longitude;
              }

              if (latitude !== undefined && longitude !== undefined) {
                locationBiasRef.current = { latitude, longitude };
              }
            }
          }

          const response = await placesService.autocomplete({
            input: query,
            latitude,
            longitude,
            session_token: ensureSessionToken(),
          });
          if (generation !== fetchGenerationRef.current) return;
          setSuggestions(response.data?.data ?? []);
        } catch {
          if (generation !== fetchGenerationRef.current) return;
          setSuggestions([]);
        } finally {
          if (generation !== fetchGenerationRef.current) return;
          setIsLoading(false);
          setShowSuggestions(query.length >= 2);
        }
      })();
    }, 300);

    return () => clearTimeout(timer);
  }, [query, usePreciseLocation, biasToUserLocation, citiesOnly]);

  const handleUserQueryChange = (text: string) => {
    if (isProgrammaticUpdateRef.current) return;
    committedQueryRef.current = null;
    if (text.trim().length >= 2) {
      ensureSessionToken();
    } else {
      resetSessionToken();
    }
    setQuery(text);
  };

  const commitLocationSelection = (
    location: GeoLocation,
    label: string,
    nextStreetAddress?: string | null,
    nextPostalCode?: string | null,
  ) => {
    fetchGenerationRef.current += 1;
    const normalizedStreetAddress = nextStreetAddress?.trim() ?? location.street_address ?? null;
    const normalizedPostalCode = nextPostalCode?.trim() ?? location.postal_code ?? null;
    const nextLocation: GeoLocation = {
      ...location,
      street_address: normalizedStreetAddress || null,
      postal_code: normalizedPostalCode || null,
    };

    if (showAddressFields) {
      setStreetAddress(normalizedStreetAddress ?? "");
      setPostalCode(normalizedPostalCode ?? "");
    }

    resetSessionToken();
    setSuggestions([]);
    setShowSuggestions(false);
    setIsLoading(false);
    setCoreLocation(nextLocation);
    onLocationSelected(nextLocation);
    applyProgrammaticQuery(label, true);
    if (!inModal) {
      setTimeout(() => Keyboard.dismiss(), 0);
    }
  };

  const handleGooglePlaceSelect = async (place: PlaceAutocompleteSuggestionDAO) => {
    if (citiesOnly) {
      const city = citySuggestionsRef.current.get(place.place_id);
      if (city) {
        commitLocationSelection(city.location, formatLocationLabel(city.location));
      }
      return;
    }

    const generation = ++fetchGenerationRef.current;
    setIsLoading(true);

    try {
      const response = await placesService.getDetails({
        place_id: place.place_id,
        session_token: sessionTokenRef.current ?? undefined,
      });
      if (generation !== fetchGenerationRef.current) return;

      const details = response.data?.data;
      if (!details) throw new Error("Place details missing");

      const completeAddressRaw =
        details.formatted_address?.trim() ||
        details.street_address?.trim() ||
        "";
      const completeAddress = completeAddressRaw
        ? truncateStreetAddress(completeAddressRaw)
        : null;

      const location: GeoLocation = {
        street_address: completeAddress,
        postal_code: details.postal_code ?? null,
        city: details.city,
        region: details.region,
        country: details.country,
        latitude: details.latitude,
        longitude: details.longitude,
      };
      commitLocationSelection(
        location,
        formatGooglePlaceLabel(details),
        completeAddress,
        details.postal_code,
      );
    } catch {
      if (generation !== fetchGenerationRef.current) return;
      setIsLoading(false);
    }
  };

  const handleStreetAddressChange = (text: string) => {
    setStreetAddress(text);
    if (!coreLocation) return;
    onLocationSelected({
      ...coreLocation,
      street_address: text.trim() || null,
      postal_code: postalCode.trim() || null,
    });
  };

  const handlePostalCodeChange = (text: string) => {
    setPostalCode(text);
    if (!coreLocation) return;
    onLocationSelected({
      ...coreLocation,
      street_address: streetAddress.trim() || null,
      postal_code: text.trim() || null,
    });
  };

  const handleUseCurrentLocation = async () => {
    if (isGeolocating) return;
    setIsGeolocating(true);
    setLocationError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationError(t("common.locationInput.permissionDenied"));
        return;
      }

      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: usePreciseLocation ? Location.Accuracy.Balanced : Location.Accuracy.Low,
      });
      const location = await reverseGeocodeMapboxPlace(coords.latitude, coords.longitude);
      if (!location) {
        setLocationError(t("common.locationInput.notFound"));
        return;
      }
      commitLocationSelection(location, formatLocationLabel(location));
    } catch {
      setLocationError(t("common.locationInput.failed"));
    } finally {
      setIsGeolocating(false);
    }
  };

  useEffect(() => {
    onQueryChange?.(query);
  }, [query, onQueryChange]);

  const clearInput = () => {
    fetchGenerationRef.current += 1;
    applyProgrammaticQuery("", false);
    setSuggestions([]);
    setShowSuggestions(false);
    setIsLoading(false);
    resetSessionToken();
    setCoreLocation(null);
    if (showAddressFields) {
      setStreetAddress("");
      setPostalCode("");
    }
  };

  return (
    <View className={containerClassName}>
      {/* Search input */}
      <View className="relative mb-2">
        <TextInput
          placeholder={placeholder}
          value={query}
          onChangeText={handleUserQueryChange}
          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
          autoCorrect={false}
          autoCapitalize="none"
          containerClassName="mb-0"
          style={{ paddingLeft: 40 }}
        />
        <View className="pointer-events-none absolute left-4 top-0 bottom-0 justify-center">
          <Search size={18} color="#9CA3AF" />
        </View>
        <View className="absolute right-4 top-0 bottom-0 justify-center">
          {isLoading ? (
            <PageLoader fullPage={false} size="small" />
          ) : query.length > 0 ? (
            <Pressable onPress={clearInput} className="p-1 cursor-pointer">
              <X size={16} color="#9CA3AF" />
            </Pressable>
          ) : null}
        </View>
      </View>

      {showSuggestions && suggestions.length > 0 && (
        <View className="bg-card dark:bg-dk-card border border-gray-200 dark:border-dk-border rounded-xl overflow-hidden mb-4">
          {suggestions.map((place, index) => {
            const rowClassName = `flex-row items-start gap-3 px-4 py-3 ${
              index < suggestions.length - 1
                ? "border-b border-gray-100 dark:border-dk-line"
                : ""
            }`;

            const rowContent = (
              <View className={rowClassName}>
                <MapPin size={18} color={iconColor} className="mt-0.5 shrink-0" />
                <View className="flex-1">
                  <Text className="font-geist-medium text-[15px] text-ink dark:text-dk-text">
                    {place.primary_text}
                  </Text>
                  <Text
                    className="font-geist text-sm text-gray-500 dark:text-dk-muted"
                    numberOfLines={1}
                  >
                    {place.secondary_text}
                  </Text>
                </View>
              </View>
            );

            if (inModal) {
              return (
                <TouchableOpacity
                  key={place.place_id ?? index}
                  activeOpacity={0.7}
                  onPress={() => void handleGooglePlaceSelect(place)}
                >
                  {rowContent}
                </TouchableOpacity>
              );
            }

            return (
              <Pressable
                key={place.place_id ?? index}
                onPress={() => void handleGooglePlaceSelect(place)}
                className="cursor-pointer active:opacity-70"
              >
                {rowContent}
              </Pressable>
            );
          })}
        </View>
      )}

      {/* No results */}
      {showSuggestions &&
        !isLoading &&
        suggestions.length === 0 &&
        query.length >= 2 && (
          <View className="bg-card dark:bg-dk-page border border-gray-200 dark:border-dk-border rounded-xl px-4 py-4 mb-4 items-center">
            <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
              No locations found for &quot;{query}&quot;
            </Text>
          </View>
        )}

      {/* Address details — only shown when editing a home address */}
      {showAddressFields && (
        <View className="gap-4 mb-4">
          <TextInput
            label="STREET ADDRESS"
            value={streetAddress}
            onChangeText={handleStreetAddressChange}
            placeholder="Street, house/apartment number"
            autoCorrect={false}
            containerClassName="mb-0"
          />
          <TextInput
            label="POSTAL CODE"
            value={postalCode}
            onChangeText={handlePostalCodeChange}
            placeholder="Postal / ZIP code"
            autoCorrect={false}
            autoCapitalize="characters"
            containerClassName="mb-0"
          />
        </View>
      )}

      {/* Use current location */}
      {(() => {
        const buttonClassName = `flex-row items-center gap-3 bg-card dark:bg-dk-card rounded-2xl border border-brand/30 px-4 py-3.5 cursor-pointer ${
          isGeolocating ? "opacity-60" : ""
        }`;
        const buttonContent = (
          <View className="flex-row items-center gap-3">
            <View className="w-10 h-10 rounded-full bg-brand/10 items-center justify-center">
              {isGeolocating ? (
                <PageLoader fullPage={false} size="small" />
              ) : (
                <Target size={18} color={iconColor} />
              )}
            </View>
            <View className="flex-1">
              <Text className="font-geist-bold text-[15px] text-ink dark:text-dk-text">
                Use my current location
              </Text>
              <Text className="font-geist text-sm text-brand dark:text-dk-text">
                {isGeolocating ? "Detecting..." : "GPS-detected"}
              </Text>
            </View>
          </View>
        );

        return inModal ? (
          <TouchableOpacity
            activeOpacity={0.7}
            disabled={isGeolocating}
            onPress={() => void handleUseCurrentLocation()}
            className={buttonClassName}
          >
            {buttonContent}
          </TouchableOpacity>
        ) : (
          <Pressable
            disabled={isGeolocating}
            onPress={() => void handleUseCurrentLocation()}
            className={buttonClassName}
          >
            {buttonContent}
          </Pressable>
        );
      })()}
      {locationError ? (
        <Text className="font-geist text-sm text-red-500 mt-2">{locationError}</Text>
      ) : null}
    </View>
  );
}
