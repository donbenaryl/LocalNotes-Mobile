import { Pressable, Text, View } from "react-native";
import { Globe, MapPin } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { CollectionCover } from "./CollectionCover";
import { EngagementRow } from "@/components/ui/EngagementRow";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT, brandColor } from "@/constants/colors";
import type { CardOptionsMenuItem } from "@/components/ui/CardOptionsMenu";
import type { CollectionDAO } from "@/http/collection-api/types";
import { useCollectionLike } from "@/hooks/useCollectionLike";
import { useCollectionSave } from "@/hooks/useCollectionSave";
import { useOpenCollectionShare } from "@/hooks/useOpenCollectionShare";
import {
  canSaveCollection,
  canShareCollection,
  collectionPrivacyDisplay,
  formatCollectionLocations,
} from "@/utils/collectionMenu";
import { hasCoverImage } from "@/utils/collectionCover";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { CollectionOptionsMenu } from "./CollectionOptionsMenu";
import { PRIVACY_ICONS } from "./collectionPrivacyIcons";

interface CollectionCardProps {
  collection: CollectionDAO;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Menu items for a collection you don't own (e.g. Move / Remove from the holding collection). */
  extraMenuItems?: CardOptionsMenuItem[];
  /** Show the privacy label (Saved > Collections only); elsewhere shows locations / a globe. */
  showPrivacy?: boolean;
}

const CARD_PRESSABLE_STYLE = { flex: 1, minWidth: 0 } as const;
const CARD_SURFACE_STYLE = {
  borderRadius: 12,
  overflow: "hidden",
  padding: 8,
} as const;

/** Grid tile for the Saved, Profile and Discovery collection grids. */
export function CollectionCard({
  collection,
  onPress,
  onLongPress,
  extraMenuItems,
  showPrivacy = false,
}: CollectionCardProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const locationLabel = formatCollectionLocations(collection.locations);
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const count = t("collections.card.itemCount", {
    count: collection.item_count,
  });
  const privacyDisplay = collectionPrivacyDisplay(collection.privacy);
  const privacyLabel = t(privacyDisplay.labelKey);
  const PrivacyIcon = PRIVACY_ICONS[privacyDisplay.iconKey];
  const isDark = colorScheme === "dark";
  const iconMuted = isDark ? "#A79E92" : "#4b4f57";
  const iconBrand = brandColor(isDark);
  const { isLiked, likes, isLiking, toggleLike } = useCollectionLike(collection);
  const { isSaved, saves, isSaving, toggleSave } = useCollectionSave(collection);
  const share = useOpenCollectionShare(collection);
  const hasMenu = collection.is_owner || Boolean(extraMenuItems?.length);
  const hasCover = hasCoverImage(collection.cover_images);
  const menu = hasMenu ? (
    <CollectionOptionsMenu
      collection={collection}
      extraMenuItems={extraMenuItems}
    />
  ) : null;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`${collection.name}, ${count}${
        showPrivacy ? `, ${privacyLabel}` : locationLabel ? `, ${locationLabel}` : ""
      }`}
      style={CARD_PRESSABLE_STYLE}
      className="cursor-pointer active:opacity-80"
    >
      <View style={CARD_SURFACE_STYLE} className="bg-soft dark:bg-dk-card">
        {hasCover ? (
          <View>
            <CollectionCover images={collection.cover_images} variant="split" />
            {menu ? (
              <View className="absolute right-2 top-2 z-10 rounded-full bg-white/90 dark:bg-dk-page/80">
                {menu}
              </View>
            ) : null}
          </View>
        ) : null}
        <View
          className={`min-w-0 px-1 pb-1 ${hasCover ? "pt-3" : "pt-1"}`}
        >
          <View className="flex-row items-center gap-1">
            <Text
              numberOfLines={1}
              className="min-w-0 flex-1 font-geist-bold text-lg text-ink dark:text-dk-text"
            >
              {collection.name}
            </Text>
            {hasCover ? null : menu}
          </View>
          {collection.matched_item?.name ? (
            <Text
              numberOfLines={1}
              className="mt-0.5 font-geist-semibold text-xs text-brand dark:text-dk-muted"
            >
              {t("search.matchedItem", { name: collection.matched_item.name })}
            </Text>
          ) : null}
          <View className="mt-1 mb-1 flex-row items-center gap-1">
            <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
              {count}
            </Text>
            {showPrivacy ? (
              <View className="min-w-0 shrink flex-row items-center gap-1">
                <Text>·</Text>
                <PrivacyIcon size={14} color={iconColor} />
                <Text
                  numberOfLines={1}
                  className="min-w-0 shrink font-geist text-sm text-gray-500 dark:text-dk-muted"
                >
                  {privacyLabel}
                </Text>
              </View>
            ) : (
              <View className="min-w-0 shrink flex-row items-center gap-1">
                <Text>·</Text>
                {locationLabel ? (
                  <>
                    <MapPin size={14} color={iconColor} />
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      className="min-w-0 shrink font-geist text-sm text-gray-500 dark:text-dk-muted"
                    >
                      {locationLabel}
                    </Text>
                  </>
                ) : (
                  <>
                    <Globe size={14} color={iconColor} />
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      className="min-w-0 shrink font-geist text-sm text-gray-500 dark:text-dk-muted"
                    >
                      {t("collections.card.global")}
                    </Text>
                  </>
                )}
              </View>
            )}
          </View>
          <EngagementRow
            ownerId={collection.owner.id}
            ownerName={collection.owner.name}
            ownerImage={resolveImageUrl(collection.owner.profile_image) ?? undefined}
            isLiked={isLiked}
            likes={likes}
            isLiking={isLiking}
            isSaved={isSaved}
            saves={saves}
            isSaving={isSaving}
            saveDisabled={!canSaveCollection(collection)}
            showShare={canShareCollection(collection)}
            iconMuted={iconMuted}
            iconBrand={iconBrand}
            likeLabel={isLiked ? t("collections.card.liked") : t("collections.card.like")}
            saveLabel={isSaved ? t("collections.card.saved") : t("collections.card.save")}
            shareLabel={t("collections.card.share")}
            onLike={() => void toggleLike()}
            onSave={() => void toggleSave()}
            onShare={share}
          />
        </View>
      </View>
    </Pressable>
  );
}
