import { useEffect } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { AppOverlayHost } from "@/components/ui/AppOverlayHost";
import { Modal } from "@/components/ui/Modal";
import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { PicksMasonryGrid } from "@/components/ui/PicksMasonryGrid";
import { BusinessCardDetailed } from "@/components/ui/BusinessCardDetailed";
import { PeopleCard } from "@/components/PageComponents/People/PeopleCard";
import { useListDetailOpenStore } from "@/stores/useListDetailOpenStore";
import { patchBusinessSearchFollow } from "@/utils/businessCachePatch";
import type { SearchMapMarker } from "@/utils/searchMapMarkers";

/** Modal drag handle (pt-3 pb-3) + sheet bottom padding (pb-10). */
const SHEET_CHROME = 12 + 12 + 40;

interface SearchMapPinSheetProps {
  visible: boolean;
  onClose: () => void;
  marker: SearchMapMarker | null;
}

export function SearchMapPinSheet({
  visible,
  onClose,
  marker,
}: SearchMapPinSheetProps) {
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scrollMaxHeight = height - insets.top - SHEET_CHROME;
  const queryClient = useQueryClient();

  // Business cards share through the overlay host, which must nest in this
  // modal on iOS. Registering makes the root host stand down, as ListDetailModal does.
  const hostsOverlays = visible && marker?.kind === "business";
  const pushOverlayHost = useListDetailOpenStore((s) => s.push);
  const popOverlayHost = useListDetailOpenStore((s) => s.pop);
  useEffect(() => {
    if (!hostsOverlays) return;
    pushOverlayHost();
    return () => popOverlayHost();
  }, [hostsOverlays, pushOverlayHost, popOverlayHost]);

  const countLabel = (() => {
    if (!marker) return "";
    const count = marker.items.length;
    switch (marker.kind) {
      case "list":
        return t("search.map.pinSheet.lists", { count });
      case "pick":
        return t("search.map.pinSheet.picks", { count });
      case "person":
        return t("search.map.pinSheet.people", { count });
      case "business":
        return t("search.map.pinSheet.places", { count });
    }
  })();

  const locationLabel =
    marker?.subtitle?.trim() || marker?.title?.trim() || undefined;

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      position="bottom"
      withCloseIcon={false}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ maxHeight: scrollMaxHeight }}
        className="-mx-4"
        contentContainerClassName="gap-3 px-4 pb-2"
      >
        {marker ? (
          <View className="gap-1 px-0 pb-1">
            {locationLabel ? (
              <Text
                className="font-geist-bold text-base text-ink dark:text-dk-text"
                numberOfLines={2}
              >
                {locationLabel}
              </Text>
            ) : null}
            <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
              {countLabel}
            </Text>
          </View>
        ) : null}

        {marker?.kind === "list"
          ? marker.items.map((list) => (
              <ListCardDetailed key={list.id} list={list} />
            ))
          : null}

        {marker?.kind === "pick" ? (
          <PicksMasonryGrid picks={marker.items} readOnly />
        ) : null}

        {marker?.kind === "person"
          ? marker.items.map((person) => (
              <PeopleCard key={person.id} data={person} />
            ))
          : null}

        {marker?.kind === "business"
          ? marker.items.map((business) => (
              <BusinessCardDetailed
                key={business.id}
                business={business}
                viewOrigin="search"
                onFollowChange={(id, isFollowed) =>
                  patchBusinessSearchFollow(queryClient, id, isFollowed)
                }
              />
            ))
          : null}
      </ScrollView>
      {hostsOverlays ? <AppOverlayHost scope="listDetail" /> : null}
    </Modal>
  );
}
