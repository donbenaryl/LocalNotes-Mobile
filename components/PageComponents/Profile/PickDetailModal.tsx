import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  Bookmark,
  ChevronRight,
  MapPin,
  Navigation,
} from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, usePathname, useRouter } from "expo-router";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { MapAppPicker, useMapAppPicker } from "@/components/ui/MapAppPicker";
import { Modal } from "@/components/ui/Modal";
import { AppRefreshControl } from "@/components/ui/AppRefreshControl";
import { ImageFullScreen } from "@/components/ui/ImageFullScreen";
import { NoImage } from "@/components/ui/NoImage";
import { PersonalityMatchPill } from "@/components/ui/PersonalityMatchPill";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { pickDetailGallery, pickVideoThumbnailUrl } from "@/utils/pickVideoMedia";
import { PickVideoSlide } from "./PickVideoSlide";
import { isOthersCategoryName } from "@/utils/listCategories";
import { getEmbeddedMatchPercent } from "@/utils/matchScore";
import { resolveUserLabels } from "@/utils/userDisplayName";
import listService from "@/http/list-api/list.service";
import type { ListItemDAO, ListItemPublic } from "@/http/list-api/types";
import { Badge } from "@/components/ui/Badge";
import { useAuthStore } from "@/stores/useAuthStore";
import { isBusinessAccountType } from "@/utils/businessAccount";
import type { ViewOrigin } from "@/http/types";
import { resolveViewOrigin } from "@/utils/viewTracking";
import { formatFullAddress } from "@/utils/location";
import { runAfterInteractions } from "@/utils/runAfterInteractions";
import { openListFromPick } from "@/utils/openListFromPick";
import { usePickSave } from "@/hooks/usePickSave";
import { brandColor } from "@/constants/colors";
import { useListDetailModalStore } from "@/stores/useListDetailModalStore";

interface PickDetailModalProps {
  visible: boolean;
  onClose: () => void;
  data: ListItemPublic;
  viewOrigin?: ViewOrigin;
}

const GRADIENT_FILL = {
  position: "absolute" as const,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  borderRadius: 18,
};

function formatCategoryLabel(data: ListItemPublic): string | null {
  if (data.categories.length === 0) return null;
  return data.categories
    .map((category) =>
      isOthersCategoryName(category) ? (data.others_name ?? category) : category,
    )
    .join(" · ");
}

function getListCoverImageUrl(list: ListItemDAO): string | null {
  const cover = resolveImageUrl(list.image_url);
  if (cover) return cover;

  for (const item of list.items ?? []) {
    const itemImage =
      resolveImageUrl(item.images?.[0]?.url) ??
      resolveImageUrl(item.business?.logo);
    if (itemImage) return itemImage;
  }

  return null;
}

interface AppearsInListCardProps {
  list: ListItemDAO;
  onPress: () => void;
}

function AppearsInListCard({ list, onPress }: AppearsInListCardProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const imageUrl = getListCoverImageUrl(list);
  const chevronColor = colorScheme === "dark" ? "#CFC7BB" : "#1A1714";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={list.name}
      className="cursor-pointer flex-row items-center gap-3 rounded-xl bg-card p-2 dark:bg-dk-page border border-gray-100 dark:border-dk-line"
    >
      {imageUrl ? (
        <View className="h-[40px] w-[40px] shrink-0 overflow-hidden rounded-lg bg-soft dark:bg-dk-card">
          <Image source={{ uri: imageUrl }} className="h-full w-full" resizeMode="cover" />
        </View>
      ) : (
        <NoImage
          size="md"
          appearance="flat"
          personalityColor={list.account.personality_color}
          outerClassName="h-[40px] w-[40px]"
        />
      )}

      <View className="min-w-0 flex-1">
        <Text
          className="font-geist-bold text-md leading-6 text-ink dark:text-dk-text"
          numberOfLines={2}
        >
          {list.name}
        </Text>
        <Text className="mt-1 text-xs text-gray-500 dark:text-dk-muted">
          {t("profile.picks.byAuthor", {
            name: resolveUserLabels(list.account).primary,
          })}
        </Text>
      </View>

      <ChevronRight size={22} color={chevronColor} />
    </Pressable>
  );
}

export function PickDetailModal({
  visible,
  onClose,
  data,
  viewOrigin,
}: PickDetailModalProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const { origin } = useLocalSearchParams<{ origin?: string }>();
  const resolvedViewOrigin = resolveViewOrigin({
    explicitOrigin: viewOrigin,
    pathname,
    queryOrigin: origin,
  });
  const accountType = useAuthStore((s) => s.accountType ?? s.user?.accountType);
  const { colorScheme } = useColorScheme();
  const { height, width } = useWindowDimensions();
  const isDark = colorScheme === "dark";
  const directionsIconColor = isDark ? "#1A1714" : "#FFFFFF";
  const saveMuted = isDark ? "#A79E92" : "#4b4f57";
  const saveBrand = brandColor(isDark);
  const { isSaved, saves, isSaving, toggleSave } = usePickSave(data);
  const [isImageFullScreenVisible, setIsImageFullScreenVisible] =
    useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [carouselWidth, setCarouselWidth] = useState(0);
  const [relatedLists, setRelatedLists] = useState<ListItemDAO[]>([]);
  const [isRelatedListsLoading, setIsRelatedListsLoading] = useState(false);
  const [isRelatedListsError, setIsRelatedListsError] = useState(false);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const cancelOpenListRef = useRef<(() => void) | null>(null);

  // Reset derived state during render (not in an effect) when the inputs change.
  const [prevPickId, setPrevPickId] = useState(data.id);
  if (prevPickId !== data.id) {
    setPrevPickId(data.id);
    setPhotoIndex(0);
  }
  const [prevVisible, setPrevVisible] = useState(visible);
  if (prevVisible !== visible) {
    setPrevVisible(visible);
    if (!visible) {
      setRelatedLists([]);
      setIsRelatedListsLoading(false);
      setIsRelatedListsError(false);
      setIsPullRefreshing(false);
    }
  }


  const viewedPickIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    if (viewedPickIdRef.current === data.id) return;
    viewedPickIdRef.current = data.id;
    void listService.viewListItem(data.id, {
      source: "mobile",
      origin: resolvedViewOrigin,
    });
  }, [visible, data.id, resolvedViewOrigin]);

  const title = data.business_name?.trim() || t("profile.picks.untitled");
  const canClaimBusiness =
    isBusinessAccountType(accountType ?? undefined) && !data.is_verified;

  const handleClaimBusiness = () => {
    onClose();
    const locationLabelValue = formatFullAddress(data.location);
    const logo =
      resolveImageUrl(data.images?.[0]?.url) ?? data.images?.[0]?.url ?? "";
    router.push({
      pathname: "/(app)/(stack)/claim-business/form",
      params: {
        source: "pick",
        listItemId: data.id,
        targetName: title,
        hasExistingBusiness: data.business_id ? "true" : "false",
        proposedName: data.business_name ?? "",
        businessId: data.business_id ?? "",
        businessType: "",
        locationLabel: locationLabelValue,
        logo,
        contactEmail: "",
        phoneNumber: "",
      },
    });
  };
  const locationLabel = formatFullAddress(data.location) || null;
  const categoryLabel = formatCategoryLabel(data);
  // Server-computed against the pick's owner; hidden on your own picks.
  const showMatch = !data.is_owner;
  const personalityMatch = getEmbeddedMatchPercent(data.owner);
  const hasCoords =
    data.location?.latitude != null &&
    data.location?.longitude != null &&
    !(data.location.latitude === 0 && data.location.longitude === 0);
  const gallery = useMemo(() => pickDetailGallery(data), [data]);
  const videoThumbnailUri = pickVideoThumbnailUrl(data);
  const hasVideo = gallery[0]?.type === "video";
  const photoSlides = useMemo(
    () => gallery.filter((item) => item.type === "image"),
    [gallery],
  );
  // The video is the first slide (thumbnail until tapped); photos follow it.
  const slideCount = gallery.length;
  const hasPhotos = slideCount > 0;
  const tagLabels = useMemo(
    () => data.tags.map((tag) => tag.name).filter(Boolean),
    [data.tags],
  );

  const loadRelatedLists = useCallback(
    async (opts?: { fromPull?: boolean; pickId?: string }) => {
      const pickId = opts?.pickId ?? data.id;

      if (opts?.fromPull) {
        setIsPullRefreshing(true);
      } else {
        setIsRelatedListsLoading(true);
      }
      setIsRelatedListsError(false);

      try {
        const response = await listService.searchLists({
          listItemId: pickId,
          limit: 50,
        });

        if (response.error) {
          throw new Error(response.error.message);
        }

        return response.data?.data ?? [];
      } catch (error) {
        console.error("Failed to load related lists:", error);
        throw error;
      } finally {
        setIsRelatedListsLoading(false);
        setIsPullRefreshing(false);
      }
    },
    [data.id],
  );

  useEffect(() => {
    if (!visible) return;

    const pickId = data.id;
    let cancelled = false;

    // loadRelatedLists sets the loading/error flags once it starts.
    const interactionHandle = runAfterInteractions(() => {
      void loadRelatedLists({ pickId })
        .then((lists) => {
          if (cancelled) return;
          setRelatedLists(lists ?? []);
        })
        .catch(() => {
          if (cancelled) return;
          setRelatedLists([]);
          setIsRelatedListsError(true);
        });
    });

    return () => {
      cancelled = true;
      interactionHandle.cancel();
    };
  }, [data.id, loadRelatedLists, visible]);

  const refreshRelatedLists = useCallback(
    async (opts?: { fromPull?: boolean }) => {
      try {
        const lists = await loadRelatedLists(opts);
        setRelatedLists(lists ?? []);
        setIsRelatedListsError(false);
      } catch {
        setRelatedLists([]);
        setIsRelatedListsError(true);
      }
    },
    [loadRelatedLists],
  );

  const { destination, pickerVisible, openPicker, closePicker } = useMapAppPicker();
  const [directionsHostVisible, setDirectionsHostVisible] = useState(visible);
  if (visible !== directionsHostVisible) {
    setDirectionsHostVisible(visible);
    if (!visible) closePicker();
  }

  const handleDirections = useCallback(() => {
    if (!hasCoords || !data.location) return;
    openPicker({
      latitude: data.location.latitude,
      longitude: data.location.longitude,
      label: title,
    });
  }, [hasCoords, data.location, openPicker, title]);

  const handleCarouselScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (carouselWidth <= 0) return;
      const next = Math.round(
        event.nativeEvent.contentOffset.x / carouselWidth,
      );
      setPhotoIndex(Math.max(0, Math.min(next, slideCount - 1)));
    },
    [carouselWidth, slideCount],
  );

  const openGalleryAt = useCallback((index: number) => {
    setSelectedImageIndex(index);
    setIsImageFullScreenVisible(true);
  }, []);

  const isImageViewerOpen = isImageFullScreenVisible && gallery.length > 0;
  const isPickSheetVisible = visible && !isImageViewerOpen && !pickerVisible;

  // Dismiss this sheet first, then present the list from the app-level host.
  // Presenting while this native modal is still dismissing freezes iOS.
  const handleOpenList = useCallback(
    (list: ListItemDAO) => {
      cancelOpenListRef.current?.();
      cancelOpenListRef.current = openListFromPick({
        close: onClose,
        open: () =>
          useListDetailModalStore
            .getState()
            .open(list.id, resolvedViewOrigin, list),
      });
    },
    [onClose, resolvedViewOrigin],
  );

  const sheetMaxHeight = Math.max(height, 1) * 0.7;
  const appearsInCount =
    relatedLists.length > 0 ? relatedLists.length : data.list_usage_count;
  const shouldShowAppearsInSection =
    relatedLists.length > 0 ||
    data.list_usage_count > 0 ||
    isRelatedListsLoading ||
    isRelatedListsError;

  return (
    <>
      <Modal
        visible={isPickSheetVisible}
        onClose={onClose}
        position="bottom"
        withCloseIcon={false}
        avoidKeyboard={false}
      >
        <View className="relative">
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: sheetMaxHeight, minHeight: 120 }}
          className="-mx-8"
          contentContainerClassName="pb-20"
          // RefreshControl blanks flex ScrollViews on Android.
          refreshControl={
            Platform.OS === "android" ? undefined : (
              <AppRefreshControl
                refreshing={isPullRefreshing}
                onRefresh={() => {
                  void refreshRelatedLists({ fromPull: true });
                }}
              />
            )
          }
        >
          {hasPhotos ? (
            <View className="mx-3.5 mt-1">
              <View
                className="relative overflow-hidden rounded-[18px]"
                onLayout={(event) =>
                  setCarouselWidth(event.nativeEvent.layout.width)
                }
              >
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onScroll={handleCarouselScroll}
                  scrollEventThrottle={16}
                  onMomentumScrollEnd={handleCarouselScroll}
                >
                  {hasVideo && videoThumbnailUri ? (
                    <View
                      style={{
                        width: carouselWidth || width - 64,
                        aspectRatio: 16 / 9,
                      }}
                    >
                      <PickVideoSlide
                        thumbnailUri={videoThumbnailUri}
                        onPress={() => openGalleryAt(0)}
                      />
                    </View>
                  ) : null}
                  {photoSlides.map((item, index) => (
                    <Pressable
                      key={`${item.uri}-${index}`}
                      onPress={() => openGalleryAt(hasVideo ? index + 1 : index)}
                      accessibilityRole="imagebutton"
                      accessibilityLabel={t("profile.picks.viewPhoto", {
                        current: index + 1,
                        total: photoSlides.length,
                      })}
                      className="cursor-pointer"
                      style={{
                        width: carouselWidth || width - 64,
                        aspectRatio: 16 / 9,
                      }}
                    >
                      <Image
                        source={{ uri: item.uri }}
                        className="h-full w-full"
                        resizeMode="cover"
                      />
                    </Pressable>
                  ))}
                </ScrollView>

                <LinearGradient
                  colors={[
                    "rgba(12,10,8,0.88)",
                    "rgba(12,10,8,0.45)",
                    "rgba(12,10,8,0)",
                  ]}
                  locations={[0, 0.42, 0.66]}
                  start={{ x: 0, y: 1 }}
                  end={{ x: 0, y: 0 }}
                  style={GRADIENT_FILL}
                  pointerEvents="none"
                />

                <View
                  className="absolute bottom-3 left-4 right-[70px] z-[2]"
                  pointerEvents="none"
                >
                  <Text
                    className="font-geist-bold text-4xl capitalize text-white"
                    numberOfLines={2}
                  >
                    {title}
                  </Text>
                  {categoryLabel ? (
                    <Text className="mt-1 font-geist-semibold text-lg text-white/90">
                      {categoryLabel}
                    </Text>
                  ) : null}
                </View>

                {slideCount > 1 ? (
                  <View className="absolute bottom-2.5 right-2.5 z-[3] rounded-full bg-black/60 px-2.5 py-1">
                    <Text className="font-geist-bold text-[11px] text-white">
                      {t("profile.picks.photoCount", {
                        current: photoIndex + 1,
                        total: slideCount,
                      })}
                    </Text>
                  </View>
                ) : null}

                {/* <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel={t("profile.picks.closeDetails")}
                  className="absolute right-2.5 top-2.5 z-[3] h-11 w-11 cursor-pointer items-center justify-center"
                  hitSlop={4}
                >
                  <View className="h-8 w-8 items-center justify-center rounded-full bg-white/90">
                    <X size={15} color="#57534E" strokeWidth={2.4} />
                  </View>
                </Pressable> */}
              </View>

              {locationLabel || showMatch ? (
                <View className="mt-3 flex-row items-center gap-1.5 px-1.5">
                  {locationLabel ? (
                    <>
                      <MapPin size={14} color="#57534E" />
                      <Text
                        className="flex-1 font-geist-semibold text-[13px] text-gray-500 dark:text-dk-muted"
                        numberOfLines={2}
                      >
                        {locationLabel}
                      </Text>
                    </>
                  ) : (
                    <View className="flex-1" />
                  )}
                  {showMatch ? (
                    <PersonalityMatchPill percent={personalityMatch} />
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : (
            <View className="relative px-5 pt-1">
              {/* <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel={t("profile.picks.closeDetails")}
                className="absolute right-3 top-0 z-[3] h-11 w-11 cursor-pointer items-center justify-center"
                hitSlop={4}
              >
                <View className="h-8 w-8 items-center justify-center rounded-full bg-soft dark:bg-dk-card">
                  <X size={15} color="#57534E" strokeWidth={2.4} />
                </View>
              </Pressable> */}

              <Text
                className="pr-12 font-geist-extrabold text-2xl leading-7 text-ink dark:text-dk-text"
                numberOfLines={3}
              >
                {title}
              </Text>

              {locationLabel || showMatch ? (
                <View className="mt-1 flex-row items-center gap-1.5">
                  {locationLabel ? (
                    <>
                      <MapPin size={14} color="#57534E" />
                      <Text
                        className="flex-1 font-geist-semibold text-[13px] text-gray-500 dark:text-dk-muted"
                        numberOfLines={2}
                      >
                        {locationLabel}
                      </Text>
                    </>
                  ) : (
                    <View className="flex-1" />
                  )}
                  {showMatch ? (
                    <PersonalityMatchPill percent={personalityMatch} />
                  ) : null}
                </View>
              ) : null}

              {categoryLabel ? (
                <Text className="mt-1 font-geist-semibold text-[13px] text-gray-400">
                  {categoryLabel}
                </Text>
              ) : null}
            </View>
          )}

          {data.description ? (
            <View className="mx-4 mt-3.5 rounded-2xl bg-soft px-4 py-3.5 dark:bg-dk-page">
              <Text className="font-fraunces text-[15px] italic leading-6 text-ink dark:text-dk-text">
                “{data.description}”
              </Text>
            </View>
          ) : null}

          {/* Tags */}
          {tagLabels.length > 0 ? (
            <View className="mt-3 flex-row flex-wrap gap-1.5 px-4">
              {tagLabels.map((label) => (
                <Badge
                  key={label}
                  label={label}
                  size="md"
                />
          
              ))}
            </View>
          ) : null}

          {hasCoords ? (
            <View className="mt-3.5 px-4">
              <LocalNotesButton
                label={t("profile.picks.directions")}
                onPress={handleDirections}
                variant="dark"
                size="sm"
                leftIcon={<Navigation size={15} color={directionsIconColor} />}
              />
            </View>
          ) : null}

          {canClaimBusiness ? (
            <Pressable
              onPress={handleClaimBusiness}
              accessibilityRole="button"
              className="min-h-[46px] flex-1 justify-center mx-4 mt-3 cursor-pointer rounded-xl border border-brand/30 dark:border-gray-100 bg-brand-tint px-4 py-3 dark:bg-brand/15"
            >
              <Text className="text-center text-brand dark:text-dk-text">
                {t("claimBusiness.entry.claimThisBusiness")}
              </Text>
            </Pressable>
          ) : null}

          {shouldShowAppearsInSection ? (
            <View className="mt-4 px-4">
              <Text className="px-1 font-geist-bold text-[11.5px] uppercase tracking-wider text-gray-400">
                {t("profile.picks.appearsIn", {
                  count: appearsInCount,
                })}
              </Text>

              <View className="mt-3 gap-3">
                {relatedLists.map((list) => (
                  <AppearsInListCard
                    key={list.id}
                    list={list}
                    onPress={() => handleOpenList(list)}
                  />
                ))}

                {isRelatedListsLoading ? (
                  <Text className="px-1 font-geist-medium text-sm text-gray-400 dark:text-dk-faint">
                    {t("profile.lists.loading")}
                  </Text>
                ) : null}

                {isRelatedListsError ? (
                  <Pressable
                    onPress={() => void refreshRelatedLists()}
                    accessibilityRole="button"
                    className="cursor-pointer self-start px-1"
                  >
                    <Text className="font-geist-semibold text-sm text-brand dark:text-dk-text">
                      {t("profile.lists.retry")}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}
        </ScrollView>

        <Pressable
          onPress={() => void toggleSave()}
          disabled={isSaving}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? t("profile.picks.saved") : t("profile.picks.save")}
          accessibilityState={{ disabled: isSaving, selected: isSaved }}
          className="absolute bottom-3 right-0 z-10 min-h-[44px] cursor-pointer flex-row items-center gap-1.5 rounded-full bg-white px-4 py-2.5 shadow-xs dark:border-dk-line dark:bg-dk-card"
          hitSlop={8}
        >
          <Bookmark
            size={20}
            color={isSaved ? saveBrand : saveMuted}
            fill={isSaved ? saveBrand : "transparent"}
          />
          <Text
            className={
              isSaved
                ? "font-geist-semibold text-md text-brand dark:text-dk-text"
                : "font-geist-semibold text-md text-gray-500 dark:text-dk-muted"
            }
          >
            {saves}
          </Text>
        </Pressable>
        </View>
      </Modal>

      <MapAppPicker
        visible={pickerVisible}
        onClose={closePicker}
        destination={destination}
      />

      <ImageFullScreen
        media={gallery}
        initialIndex={selectedImageIndex}
        visible={isImageViewerOpen}
        onClose={() => {
          setIsImageFullScreenVisible(false);
        }}
      />

    </>
  );
}
