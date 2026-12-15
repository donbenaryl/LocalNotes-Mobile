import { useEffect, useMemo, useRef, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import MapView, { Marker, type Region } from "react-native-maps";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  CardOptionsMenu,
  type CardOptionsMenuItem,
} from "@/components/ui/CardOptionsMenu";
import { MapAppIcon, mapAppLabel, mapAppOpenMessages } from "@/components/ui/MapAppPicker";
import { MapPinMarker } from "@/components/ui/MapPinMarker";
import { buildMapPicks, getMapRegion } from "@/utils/listPickLocation";
import { mapAppsForPlatform, openMapApp } from "@/utils/mapDirections";
import { useUserCoordinates } from "@/hooks/useUserCoordinates";
import type { ListItemDAO } from "@/http/list-api/types";

interface ListDetailsMapProps {
  visible: boolean;
  list: ListItemDAO;
  initialIndex: number;
  onClose: () => void;
}

function hasValidCoordinates(
  location?: { latitude?: number; longitude?: number } | null,
): location is { latitude: number; longitude: number } {
  return (
    location != null &&
    typeof location.latitude === "number" &&
    typeof location.longitude === "number" &&
    !Number.isNaN(location.latitude) &&
    !Number.isNaN(location.longitude) &&
    !(location.latitude === 0 && location.longitude === 0)
  );
}

export function ListDetailsMap({
  visible,
  list,
  initialIndex,
  onClose,
}: ListDetailsMapProps) {
  const { t } = useTranslation();
  const { height: windowHeight } = useWindowDimensions();
  const mapRef = useRef<MapView>(null);
  const mapPicks = useMemo(() => buildMapPicks(list), [list]);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const safeInitialIndex = Math.min(
    Math.max(initialIndex, 0),
    Math.max(mapPicks.length - 1, 0),
  );
  const visibleIndexKey = visible ? `${initialIndex}:${mapPicks.length}` : null;
  const [appliedIndexKey, setAppliedIndexKey] = useState<string | null>(null);
  if (visibleIndexKey !== appliedIndexKey) {
    setAppliedIndexKey(visibleIndexKey);
    if (visibleIndexKey != null) setActiveIndex(safeInitialIndex);
  }
  const { coordinates: userCoordinates } = useUserCoordinates();

  const fallbackCenter = useMemo(() => {
    if (hasValidCoordinates(list.location)) {
      return {
        latitude: list.location.latitude,
        longitude: list.location.longitude,
      };
    }
    if (userCoordinates) {
      return {
        latitude: userCoordinates.latitude,
        longitude: userCoordinates.longitude,
      };
    }
    return null;
  }, [list.location, userCoordinates]);

  const initialRegion = useMemo(
    () => getMapRegion(mapPicks, fallbackCenter),
    [mapPicks, fallbackCenter],
  );
  const sheetMaxHeight = windowHeight * 0.42;
  const activePick = mapPicks[activeIndex];

  useEffect(() => {
    if (!visible) return;

    if (mapPicks.length === 0) {
      if (!fallbackCenter) return;
      mapRef.current?.animateToRegion(initialRegion as Region, 300);
      return;
    }

    const pick = mapPicks[activeIndex];
    if (!pick) return;

    mapRef.current?.animateToRegion(
      {
        latitude: pick.latitude,
        longitude: pick.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      },
      300,
    );
  }, [activeIndex, fallbackCenter, initialRegion, mapPicks, visible]);

  const handleSelectPick = (index: number) => {
    setActiveIndex(index);
  };

  const mapMenuItems = useMemo<CardOptionsMenuItem[]>(() => {
    if (!activePick) return [];

    const destination = {
      latitude: activePick.latitude,
      longitude: activePick.longitude,
      label: activePick.name,
    };

    return mapAppsForPlatform(Platform.OS).map((app) => ({
      kind: "action" as const,
      key: app,
      label: mapAppLabel(t, app),
      renderIcon: () => <MapAppIcon app={app} />,
      onPress: () => {
        void openMapApp(app, destination, mapAppOpenMessages(t, app));
      },
    }));
  }, [activePick, t]);

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-page dark:bg-dk-page">
        <View className="absolute left-0 right-0 top-0 z-10">
          <PageHeader
            borderless
            onBack={onClose}
            rightChild={<CardOptionsMenu items={mapMenuItems} />}
          />
        </View>

        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          initialRegion={initialRegion as Region}
          showsUserLocation={false}
          showsMyLocationButton={false}
        >
          {mapPicks.map((pick, index) => (
            <Marker
              key={pick.item.id}
              coordinate={{
                latitude: pick.latitude,
                longitude: pick.longitude,
              }}
              onPress={() => handleSelectPick(index)}
            >
              <MapPinMarker number={index + 1} isActive={index === activeIndex} />
            </Marker>
          ))}
        </MapView>

        <View
          className="absolute bottom-0 left-0 right-0 rounded-t-[18px] bg-page shadow-lg dark:bg-dk-page"
          style={{ maxHeight: sheetMaxHeight }}
        >
          <View className="my-2 h-1 w-9 self-center rounded-full bg-gray-300 dark:bg-dk-select" />
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
          >
            {mapPicks.length === 0 ? (
              <View className="px-4 py-6">
                <Text className="text-center font-geist text-sm text-gray-500 dark:text-dk-muted">
                  {t("home.unknownLocation")}
                </Text>
              </View>
            ) : (
              mapPicks.map((pick, index) => {
                const isActive = index === activeIndex;
                return (
                  <Pressable
                    key={pick.item.id}
                    onPress={() => handleSelectPick(index)}
                    className={`flex-row items-start gap-3 border-b border-soft px-4 py-3 dark:border-dk-line ${
                      isActive ? "bg-brand-tint/50" : ""
                    }`}
                  >
                    <View
                      className={`mt-0.5 h-6 w-6 items-center justify-center rounded-full ${
                        isActive ? "bg-brand" : "bg-ink"
                      }`}
                    >
                      <Text className="font-geist-bold text-[11px] text-white">
                        {index + 1}
                      </Text>
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text
                        className="font-geist-bold text-[13.5px] text-ink dark:text-dk-text"
                        numberOfLines={1}
                      >
                        {pick.name}
                      </Text>
                      <Text
                        className="mt-0.5 font-geist text-[11.5px] text-gray-500 dark:text-dk-muted"
                        numberOfLines={1}
                      >
                        {[pick.address, pick.categoryLabel]
                          .filter(Boolean)
                          .join(" · ")}
                      </Text>
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
