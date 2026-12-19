import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Check, ChevronRight, Lock, Plus } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { CollectionCover } from "./CollectionCover";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import type { CollectionMembershipDAO } from "@/http/collection-api/types";

interface CollectionRowProps {
  collection: CollectionMembershipDAO;
  /** True while this row's add request is in flight. */
  adding?: boolean;
  onAdd: (collection: CollectionMembershipDAO) => void;
  /** Opens this collection's children; omit when it cannot hold more levels. */
  onOpen?: (collection: CollectionMembershipDAO) => void;
}

/** Row in the "Save to collection" sheet: cover, name, lock, count and a + / added state. */
export function CollectionRow({
  collection,
  adding = false,
  onAdd,
  onOpen,
}: CollectionRowProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const isPrivate = collection.privacy === "Private";
  const added = collection.contains;

  return (
    <View className="flex-row items-center gap-3 py-2.5">
      <Pressable
        onPress={() => onOpen?.(collection)}
        disabled={!onOpen}
        accessibilityRole="button"
        accessibilityLabel={t("collections.sheet.openA11y", {
          name: collection.name,
        })}
        className="min-w-0 flex-1 flex-row items-center gap-3 active:opacity-70"
      >
        <CollectionCover
          images={collection.cover_images}
          title={collection.name}
          variant="sheet"
        />
        <View className="min-w-0 flex-1">
          <View className="flex-row items-center gap-1">
            {isPrivate ? (
              <Lock
                size={13}
                color={iconColor}
                accessibilityLabel={t("collections.sheet.private")}
              />
            ) : null}
            <Text
              numberOfLines={1}
              className="min-w-0 flex-1 font-geist-semibold text-[15px] text-ink dark:text-dk-text"
            >
              {collection.name}
            </Text>
          </View>
          <Text className="font-geist text-xs text-gray-500 dark:text-dk-muted">
            {t("collections.card.itemCount", { count: collection.item_count })}
          </Text>
        </View>
        {onOpen ? <ChevronRight size={18} color={iconColor} /> : null}
      </Pressable>
      <Pressable
        onPress={() => onAdd(collection)}
        disabled={added || adding}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityState={{ disabled: added || adding }}
        accessibilityLabel={
          added
            ? t("collections.sheet.added", { name: collection.name })
            : t("collections.sheet.add", { name: collection.name })
        }
        className="h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-gray-100 dark:bg-dk-elevated"
      >
        {adding ? (
          <ActivityIndicator size="small" color={iconColor} />
        ) : added ? (
          <Check size={20} color={iconColor} strokeWidth={2.5} />
        ) : (
          <Plus size={20} color={iconColor} strokeWidth={2.5} />
        )}
      </Pressable>
    </View>
  );
}
