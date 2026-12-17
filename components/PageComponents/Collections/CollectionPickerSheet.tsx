import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { Lock } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/Modal";
import { useMyCollections } from "@/hooks/useMyCollections";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { getMoveTargets } from "@/utils/collectionMenu";
import type { CollectionDAO } from "@/http/collection-api/types";
import { CollectionCover } from "./CollectionCover";

interface CollectionPickerSheetProps {
  visible: boolean;
  title: string;
  /** The collection being moved (excluded from the list), if moving a collection. */
  excludeId?: string;
  /** Where it already lives, so it is not offered as a target. */
  currentParentId?: string | null;
  /** Offer "Top level" (move a collection out of its parent). */
  allowTopLevel?: boolean;
  onClose: () => void;
  /** `null` means the top level. */
  onSelect: (collection: CollectionDAO | null) => void;
}

/** Lists my root collections as move targets. Nested pickers arrive in Phase 7. */
export function CollectionPickerSheet({
  visible,
  title,
  excludeId = "",
  currentParentId = null,
  allowTopLevel = false,
  onClose,
  onSelect,
}: CollectionPickerSheetProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const { collections, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useMyCollections({ enabled: visible });
  const targets = getMoveTargets(collections, excludeId, currentParentId);
  const showTopLevel = allowTopLevel && currentParentId !== null;

  return (
    <Modal visible={visible} onClose={onClose} position="bottom" title={title} sheetMaxHeightRatio={0.7}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        onMomentumScrollEnd={() => {
          if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
        }}
      >
        {showTopLevel ? (
          <Pressable
            onPress={() => onSelect(null)}
            accessibilityRole="button"
            className="cursor-pointer py-3 active:opacity-70"
          >
            <Text className="font-geist-semibold text-[15px] text-ink dark:text-dk-text">
              {t("collections.move.topLevel")}
            </Text>
            <Text className="font-geist text-xs text-gray-500 dark:text-dk-muted">
              {t("collections.move.topLevelSubtitle")}
            </Text>
          </Pressable>
        ) : null}
        {isPending ? (
          <View className="items-center py-6">
            <ActivityIndicator />
          </View>
        ) : isError ? (
          <Text className="py-4 text-center font-geist text-sm text-gray-500 dark:text-dk-muted">
            {t("collections.errors.load")}
          </Text>
        ) : targets.length === 0 && !showTopLevel ? (
          <Text className="py-4 font-geist text-sm text-gray-500 dark:text-dk-muted">
            {t("collections.move.empty")}
          </Text>
        ) : (
          targets.map((collection) => (
            <Pressable
              key={collection.id}
              onPress={() => onSelect(collection)}
              accessibilityRole="button"
              accessibilityLabel={collection.name}
              className="cursor-pointer flex-row items-center gap-3 py-2.5 active:opacity-70"
            >
              <CollectionCover images={collection.cover_images} variant="thumb" />
              <View className="min-w-0 flex-1 flex-row items-center gap-1">
                {collection.privacy === "Private" ? <Lock size={13} color={iconColor} /> : null}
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
            </Pressable>
          ))
        )}
      </ScrollView>
    </Modal>
  );
}
