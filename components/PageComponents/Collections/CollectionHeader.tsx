import { Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useTranslation } from "react-i18next";
import { ChevronDown, Globe, MapPin } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import type { CollectionDetailDAO } from "@/http/collection-api/types";
import { collectionPrivacyDisplay, formatCollectionLocations } from "@/utils/collectionMenu";
import { latestCoverImage } from "@/utils/collectionCover";
import { collectionMetaTimestamp } from "@/utils/collectionMeta";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { cn } from "@/utils/cn";
import { PRIVACY_ICONS } from "./collectionPrivacyIcons";
import { useCollectionOwnerMenu } from "./useCollectionOwnerMenu";

const SCRIM_COLORS = ["transparent", "rgba(0,0,0,0.65)"] as const;

interface PrivacyChipProps {
  collection: CollectionDetailDAO;
  onPress?: () => void;
}

function PrivacyChip({ collection, onPress }: PrivacyChipProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const display = collectionPrivacyDisplay(collection.privacy);
  const label = t(display.labelKey);
  const Icon = PRIVACY_ICONS[display.iconKey];
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={onPress ? t("collections.detail.meta.privacyA11y", { privacy: label }) : label}
      className={cn(
        "flex-row items-center gap-2 rounded-full border border-gray-200 px-3 py-2 dark:border-dk-border dark:bg-dk-card",
        onPress && "cursor-pointer active:opacity-70",
      )}
    >
      <Icon size={16} color={iconColor} />
      <Text className="font-geist-semibold text-sm text-ink dark:text-dk-text">{label}</Text>
      {onPress ? <ChevronDown size={16} color={iconColor} /> : null}
    </Pressable>
  );
}

/** Owner chip: opens the same privacy modal as the three-dot menu's "Privacy". */
function OwnerPrivacyChip({ collection }: { collection: CollectionDetailDAO }) {
  const { modals, openPrivacy } = useCollectionOwnerMenu(collection, { height: collection.height });
  return (
    <>
      <PrivacyChip collection={collection} onPress={openPrivacy} />
      {modals}
    </>
  );
}

/** Top of the collection detail: cover with title, privacy, item count + date, description. */
export function CollectionHeader({ collection }: { collection: CollectionDetailDAO }) {
  const { t } = useTranslation();
  const cover = resolveImageUrl(latestCoverImage(collection.cover_images));
  const meta = collectionMetaTimestamp(collection.created_at, collection.updated_at);
  const when = t(meta.when.i18nKey, meta.when.params);
  const description = collection.description?.trim();
  const locationLabel = formatCollectionLocations(collection.locations);
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;

  return (
    <View className="mb-6 gap-3">
      {cover ? (
        <View className="aspect-[16/9] w-full overflow-hidden rounded-2xl bg-gray-100 dark:bg-dk-card">
          <Image
            source={{ uri: cover }}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
            cachePolicy="memory-disk"
            recyclingKey={cover}
            transition={0}
          />
          <LinearGradient
            colors={SCRIM_COLORS}
            style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "60%" }}
          />
          <View className="absolute inset-0 justify-end px-5 pb-3">
            <Text numberOfLines={2} className="font-geist-bold text-4xl text-white">
              {collection.name}
            </Text>
          </View>
        </View>
      ) : (
        <Text className="font-geist-bold text-4xl text-ink dark:text-dk-text">{collection.name}</Text>
      )}

      <View className="flex-row flex-wrap items-center gap-x-2 gap-y-2">
        {collection.is_owner ? (
          <OwnerPrivacyChip collection={collection} />
        ) : (
          <PrivacyChip collection={collection} />
        )}
        <Text className="ml-2 font-geist text-sm text-gray-500 dark:text-dk-muted">
          {`${t("collections.card.itemCount", { count: collection.item_count })} · ${t(
            `collections.detail.meta.${meta.kind}`,
            { when },
          )}`}
        </Text>
      </View>

      {/* Location Section */}
      <View className="flex-row items-center gap-1.5 self-start rounded-full border border-gray-200 px-2.5 py-1 dark:border-dk-border dark:bg-dk-card">
        {locationLabel ? (
          <MapPin size={14} color={iconColor} />
        ) : (
          <Globe size={14} color={iconColor} />
        )}
        <Text
          numberOfLines={1}
          className="shrink font-geist-semibold text-xs text-ink dark:text-dk-text"
        >
          {locationLabel ?? t("collections.card.global")}
        </Text>
      </View>

      {description ? (
        <Text className="font-geist text-base leading-6 text-ink dark:text-dk-body">{description}</Text>
      ) : null}
    </View>
  );
}
