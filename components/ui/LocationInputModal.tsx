import { useRef, useState, useEffect, useCallback } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal as RNModal,
  PanResponder,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MapPin, Bookmark, ChevronDown, Globe, Navigation } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useColorScheme } from 'nativewind';
import { LocationInput } from '@/components/ui/LocationInput';
import { KeyboardAwareScrollView } from '@/components/ui/KeyboardAwareScrollView';
import { LocalNotesButton } from '@/components/ui/LocalNotesButton';
import { SectionLabel } from '@/components/ui/SectionLabel';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Location as GeoLocation } from '@/http/list-api/types';
import { useEnableLocationPrompt } from '@/hooks/useEnableLocationPrompt';
import type { EnableLocationAction } from '@/utils/locationPermission';

export function formatLocationLabel(location: GeoLocation): string {
  // street_address holds the complete address when set from Google Places.
  if (location.street_address?.trim()) {
    return location.street_address.trim();
  }
  if (location.region?.trim() && location.city?.trim()) {
    return `${location.city.trim()}, ${location.region.trim()}`;
  }
  return location.city?.trim() || location.region?.trim() || "";
}

function truncateChipLabel(label: string): string {
  return label.length > 15 ? `${label.slice(0, 15)}...` : label;
}

function getRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Searched today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 14) return `${diffDays} days ago`;
  const weeks = Math.floor(diffDays / 7);
  return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
}

const RECENT_SEARCHES_KEY = 'location_recent_searches';

type RecentSearchEntry = { location: GeoLocation; label: string; timestamp: number };

interface LocationInputModalProps {
  visible: boolean;
  onClose: () => void;
  onLocationSelected: (location: GeoLocation) => void;
  onAllSelected?: () => void;
  isAllSelected?: boolean;
  defaultValue?: string;
  /** City-only search (Mapbox) instead of Google Places. */
  citiesOnly?: boolean;
  enableLocationAction?: EnableLocationAction;
  /** Resolves true when location permission is now granted. */
  onEnableLocation?: () => Promise<boolean>;
  /** Called after location was enabled from the picker. */
  onCurrentLocationEnabled?: () => void;
}

interface LocationInputModalTriggerProps {
  cityLabel: string;
  isAllSelected?: boolean;
  onLocationSelected: (location: GeoLocation) => void;
  onAllSelected?: () => void;
  citiesOnly?: boolean;
  /** Show a skeleton instead of the chip while the default location resolves. */
  isLoading?: boolean;
  /** Called after the user enables device location from the picker. */
  onCurrentLocationEnabled?: () => void;
}

export function LocationInputModalTrigger({
  cityLabel,
  isAllSelected = false,
  onLocationSelected,
  onAllSelected,
  citiesOnly = false,
  isLoading = false,
  onCurrentLocationEnabled,
}: LocationInputModalTriggerProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [selectedAddressLabel, setSelectedAddressLabel] = useState<string | null>(null);
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === 'dark' ? '#F7F3EC' : '#1A1714';
  const { action: enableLocationAction, onEnable } = useEnableLocationPrompt();

  const fullLabel = isAllSelected
    ? t('home.location.chooseLocation')
    : selectedAddressLabel || cityLabel;
  const label = truncateChipLabel(fullLabel);

  if (isLoading) {
    return (
      <View className="flex-row items-center">
        <MapPin size={13} color="#6B7280" />
        <Skeleton className="ml-1 h-4 w-24 rounded-lg" />
      </View>
    );
  }

  return (
    <>
      <LocalNotesButton
        label={label}
        onPress={() => setVisible(true)}
        variant="light"
        size="xs"
        isRounded
        isWidthFull={false}
        leftIcon={<MapPin size={14} color={iconColor} />}
        rightIcon={<ChevronDown size={12} color={iconColor} />}
      />
      <LocationInputModal
        visible={visible}
        isAllSelected={isAllSelected}
        citiesOnly={citiesOnly}
        enableLocationAction={enableLocationAction}
        onEnableLocation={onEnable}
        onCurrentLocationEnabled={() => {
          setSelectedAddressLabel(null);
          onCurrentLocationEnabled?.();
        }}
        onClose={() => setVisible(false)}
        onLocationSelected={(loc) => {
          setSelectedAddressLabel(formatLocationLabel(loc));
          onLocationSelected(loc);
          setVisible(false);
        }}
        onAllSelected={
          onAllSelected
            ? () => {
                setSelectedAddressLabel(null);
                onAllSelected();
                setVisible(false);
              }
            : undefined
        }
      />
    </>
  );
}

interface LocationPickerChipProps {
  cityLabel: string;
  isLoading?: boolean;
  isAllSelected?: boolean;
  onLocationSelected: (location: GeoLocation) => void;
  onAllSelected?: () => void;
  onCurrentLocationEnabled?: () => void;
  citiesOnly?: boolean;
}

export function LocationPickerChip({
  cityLabel,
  isLoading = false,
  isAllSelected = false,
  onLocationSelected,
  onAllSelected,
  onCurrentLocationEnabled,
  citiesOnly = false,
}: LocationPickerChipProps) {
  return (
    <LocationInputModalTrigger
      cityLabel={cityLabel}
      isLoading={isLoading}
      isAllSelected={isAllSelected}
      onLocationSelected={onLocationSelected}
      onAllSelected={onAllSelected}
      onCurrentLocationEnabled={onCurrentLocationEnabled}
      citiesOnly={citiesOnly}
    />
  );
}

export function LocationInputModal({
  visible,
  onClose,
  onLocationSelected,
  onAllSelected,
  isAllSelected = false,
  citiesOnly = false,
  enableLocationAction = 'none',
  onEnableLocation,
  onCurrentLocationEnabled,
}: LocationInputModalProps) {
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  const translateY = useRef(new Animated.Value(height)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  const [isSearchMode, setIsSearchMode] = useState(false);
  const [recentSearches, setRecentSearches] = useState<RecentSearchEntry[]>([]);

  const savedLocations: { location: GeoLocation; label: string; note?: string }[] = [];

  const slideDown = useCallback(
    (onDone?: () => void) => {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: height,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true,
        }),
      ]).start(() => onDone?.());
    },
    [translateY, backdropOpacity, height]
  );

  const handleClose = useCallback(() => slideDown(onClose), [slideDown, onClose]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 5,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 80 || gestureState.vy > 0.5) {
          Animated.parallel([
            Animated.timing(translateY, {
              toValue: height,
              duration: 220,
              useNativeDriver: true,
            }),
            Animated.timing(backdropOpacity, {
              toValue: 0,
              duration: 220,
              useNativeDriver: true,
            }),
          ]).start(onClose);
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 0,
            speed: 20,
          }).start();
        }
      },
    })
  ).current;

  const loadRecentSearches = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
      if (raw) {
        setRecentSearches(JSON.parse(raw) as RecentSearchEntry[]);
      }
    } catch {
      // silently fail
    }
  }, []);

  const saveRecentSearch = useCallback((location: GeoLocation, label: string) => {
    const entry: RecentSearchEntry = { location, label, timestamp: Date.now() };
    setRecentSearches((prev) => {
      const filtered = prev.filter(
        (r) => !(r.location.city === location.city && r.location.region === location.region)
      );
      const updated = [entry, ...filtered].slice(0, 3);
      AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const handleSelect = useCallback(
    (location: GeoLocation) => {
      const label = formatLocationLabel(location);
      saveRecentSearch(location, label);
      onLocationSelected(location);
      slideDown(onClose);
    },
    [saveRecentSearch, onLocationSelected, onClose, slideDown]
  );

  const handleAllSelect = useCallback(() => {
    onAllSelected?.();
    slideDown(onClose);
  }, [onAllSelected, onClose, slideDown]);

  const handleEnableLocation = useCallback(async () => {
    const granted = await onEnableLocation?.();
    if (granted) {
      onCurrentLocationEnabled?.();
      slideDown(onClose);
    }
  }, [onEnableLocation, onCurrentLocationEnabled, onClose, slideDown]);

  useEffect(() => {
    if (visible) {
      setIsSearchMode(false);
      translateY.setValue(height);
      backdropOpacity.setValue(0);

      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 0,
          speed: 20,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();

      loadRecentSearches();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View
          style={[{ opacity: backdropOpacity }]}
          className="absolute inset-0"
          pointerEvents="none"
        >
          <View className="absolute inset-0 bg-ink/50" />
        </Animated.View>
        <Pressable
          className="absolute inset-0"
          onPress={handleClose}
          style={{ backgroundColor: 'transparent' }}
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-end"
          pointerEvents="box-none"
        >
          <Animated.View
            style={{ transform: [{ translateY }] }}
            className="bg-card dark:bg-dk-page rounded-t-[35px] max-h-[85%]"
          >
            <View
              className="w-full items-center pt-3 pb-2"
              {...panResponder.panHandlers}
            >
              <View className="w-24 h-[5px] rounded-full bg-gray-300 dark:bg-dk-select" />
            </View>

            <View className="flex-row items-center justify-between px-6 pt-2 pb-4">
              <Text className="font-geist-bold text-xl text-ink dark:text-dk-text">
                Choose a location
              </Text>
              <Pressable onPress={handleClose} hitSlop={8} className="cursor-pointer">
                <Text className="font-geist-semibold text-base text-brand dark:text-dk-text">Done</Text>
              </Pressable>
            </View>

            <KeyboardAwareScrollView
              scrollToFocusedInput
              keyboardShouldPersistTaps="always"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 40 }}
            >
              <View className="px-0">
                <View className="px-6">
                    <LocationInput
                    inModal
                    biasToUserLocation={false}
                    citiesOnly={citiesOnly}
                    onLocationSelected={handleSelect}
                    onQueryChange={(q) => setIsSearchMode(q.length >= 2)}
                    placeholder="Search any city..."
                    />
                </View>

                {!isSearchMode && (
                  <>
                    {enableLocationAction !== 'none' && (
                      <Pressable
                        onPress={() => void handleEnableLocation()}
                        className="flex-row items-center gap-4 py-3.5 border-b border-gray-100 dark:border-dk-line cursor-pointer px-6"
                      >
                        <View className="w-10 h-10 rounded-full bg-brand-tint dark:bg-brand/20 items-center justify-center shrink-0">
                          <Navigation size={18} color="#1A1714" />
                        </View>
                        <View className="flex-1">
                          <Text className="font-geist-medium text-[15px] text-ink dark:text-dk-text">
                            {enableLocationAction === 'settings'
                              ? t('home.location.openSettings')
                              : t('home.location.enableTitle')}
                          </Text>
                          <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
                            {enableLocationAction === 'settings'
                              ? t('home.location.openSettingsDescription')
                              : t('home.location.enableDescription')}
                          </Text>
                        </View>
                      </Pressable>
                    )}

                    {onAllSelected && (
                      <Pressable
                        onPress={handleAllSelect}
                        className={`flex-row items-center gap-4 py-3.5 border-b border-gray-100 dark:border-dk-line cursor-pointer px-6${isAllSelected ? " bg-brand/10" : ""}`}
                      >
                        <View className="w-10 h-10 rounded-full bg-gray-100 dark:bg-dk-card items-center justify-center shrink-0">
                          <Globe size={18} color="#6B7280" />
                        </View>
                        <View className="flex-1">
                          <Text className="font-geist-medium text-[15px] text-ink dark:text-dk-text">
                            {t("home.location.all")}
                          </Text>
                          <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
                            {t("home.location.allDescription")}
                          </Text>
                        </View>
                        {isAllSelected && (
                          <View className="w-2.5 h-2.5 rounded-full bg-brand" />
                        )}
                      </Pressable>
                    )}

                    <View className="h-px bg-gray-100 dark:bg-dk-card mb-5" />

                    {recentSearches.length > 0 && (
                      <View className="mb-5">
                        <SectionLabel label="Recent" className="mb-3 px-6" />
                        {recentSearches.map((entry, index) => (
                          <Pressable
                            key={`${entry.location.city}-${entry.location.region}`}
                            onPress={() => handleSelect(entry.location)}
                            className={`flex-row items-center gap-4 py-3.5 border-b border-gray-100 dark:border-dk-line cursor-pointer px-6${index === 0 ? " bg-brand/10" : ""}`}
                          >
                            <View className="w-10 h-10 rounded-full bg-gray-100 dark:bg-dk-card items-center justify-center shrink-0">
                              <MapPin size={18} color="#6B7280" />
                            </View>
                            <View className="flex-1">
                              <Text className="font-geist-medium text-[15px] text-ink dark:text-dk-text">
                                {entry.label}
                              </Text>
                              <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
                                {getRelativeTime(entry.timestamp)}
                              </Text>
                            </View>
                            {index === 0 && (
                              <View className="w-2.5 h-2.5 rounded-full bg-brand" />
                            )}
                          </Pressable>
                        ))}
                      </View>
                    )}

                    {savedLocations.length > 0 && (
                      <View>
                        <SectionLabel label="Saved" className="mb-3" />
                        {savedLocations.map((entry) => (
                          <Pressable
                            key={`${entry.location.city}-${entry.location.region}`}
                            onPress={() => handleSelect(entry.location)}
                            className="flex-row items-center gap-4 py-3.5 border-b border-gray-100 dark:border-dk-line cursor-pointer"
                          >
                            <View className="w-10 h-10 rounded-full bg-brand-tint dark:bg-brand/20 items-center justify-center shrink-0">
                              <Bookmark size={18} color="#1A1714" />
                            </View>
                            <View className="flex-1">
                              <Text className="font-geist-medium text-[15px] text-ink dark:text-dk-text">
                                {entry.label}
                              </Text>
                              {entry.note && (
                                <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
                                  {entry.note}
                                </Text>
                              )}
                            </View>
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </>
                )}
              </View>
            </KeyboardAwareScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </RNModal>
  );
}
