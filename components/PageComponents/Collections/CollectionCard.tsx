import { Pressable, Text, View } from "react-native";
import { Lock } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { CollectionCover } from "./CollectionCover";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import type { CollectionDAO } from "@/http/collection-api/types";

interface CollectionCardProps {
  collection: Pick<CollectionDAO, "name" | "privacy" | "cover_images" | "item_count">;
  onPress?: () => void;
  onLongPress?: () => void;
}

/** Grid tile for the Saved, Profile and Discovery collection grids. */
export function CollectionCard({ collection, onPress, onLongPress }: CollectionCardProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const isPrivate = collection.privacy === "Private";
  const count = t("collections.card.itemCount", { count: collection.item_count });

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`${collection.name}, ${count}${
        isPrivate ? `, ${t("collections.card.privateA11y")}` : ""
      }`}
      className="flex-1 cursor-pointer active:opacity-80"
    >
      <CollectionCover images={collection.cover_images} />
      <View className="mt-2 flex-row items-center gap-1">
        {isPrivate ? <Lock size={13} color={iconColor} /> : null}
        <Text
          numberOfLines={1}
          className="min-w-0 flex-1 font-geist-semibold text-sm text-ink dark:text-dk-text"
        >
          {collection.name}
        </Text>
      </View>
      <Text className="font-geist text-xs text-gray-500 dark:text-dk-muted">{count}</Text>
    </Pressable>
  );
}
