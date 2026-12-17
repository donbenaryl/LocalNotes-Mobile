import { Pressable, Text, View } from "react-native";
import { Globe, Lock } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { CollectionCover } from "./CollectionCover";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import type { CollectionDAO } from "@/http/collection-api/types";

interface CollectionCardProps {
  collection: Pick<
    CollectionDAO,
    "name" | "privacy" | "cover_images" | "item_count"
  >;
  onPress?: () => void;
  onLongPress?: () => void;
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
}: CollectionCardProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const isPrivate = collection.privacy === "Private";
  const count = t("collections.card.itemCount", {
    count: collection.item_count,
  });
  const privacyLabel = isPrivate
    ? t("collections.card.private")
    : t("collections.card.public");
  const PrivacyIcon = isPrivate ? Lock : Globe;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`${collection.name}, ${count}, ${privacyLabel}`}
      style={CARD_PRESSABLE_STYLE}
      className="cursor-pointer active:opacity-80"
    >
      <View style={CARD_SURFACE_STYLE} className="bg-soft dark:bg-dk-card">
        <CollectionCover images={collection.cover_images} variant="split" />
        <View className="min-w-0 px-1 pb-1 pt-3">
          <Text
            numberOfLines={1}
            className="min-w-0 font-geist-bold text-lg text-ink dark:text-dk-text"
          >
            {collection.name}
          </Text>
          <View className="mt-1 flex-row items-center gap-1">
            <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
              {count} ·
            </Text>
            <PrivacyIcon size={14} color={iconColor} />
            <Text
              numberOfLines={1}
              className="min-w-0 shrink font-geist text-sm text-gray-500 dark:text-dk-muted"
            >
              {privacyLabel}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
