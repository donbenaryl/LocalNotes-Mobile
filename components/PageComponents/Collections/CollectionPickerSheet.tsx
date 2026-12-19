import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/Modal";
import { useMyCollections } from "@/hooks/useMyCollections";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { buildMovePickerRows } from "@/utils/collectionMenu";
import type { CollectionDAO } from "@/http/collection-api/types";
import { CollectionCover } from "./CollectionCover";

interface CollectionPickerSheetProps {
  visible: boolean;
  title: string;
  /** The collection being moved. It and its descendants are never offered (no cycles). */
  excludeId?: string;
  /** Where the thing being moved lives now (a collection's parent, or an item's collection). */
  currentParentId?: string | null;
  /** Offer "Top level" (move a collection out of its parent). */
  allowTopLevel?: boolean;
  /** Levels in the moved subtree: a collection's `height`, or 0 for an item. Defaults to 0. */
  subtreeHeight?: number;
  onClose: () => void;
  /** `null` means the top level. */
  onSelect: (collection: CollectionDAO | null) => void;
}

/** Browse my collections level by level and pick a destination (depth cap 3, no cycles). */
export function CollectionPickerSheet({
  visible,
  title,
  excludeId = "",
  currentParentId = null,
  allowTopLevel = false,
  subtreeHeight = 0,
  onClose,
  onSelect,
}: CollectionPickerSheetProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  // Breadcrumb of opened levels; empty means the roots.
  const [path, setPath] = useState<CollectionDAO[]>([]);
  const level = path[path.length - 1];
  const depth = path.length + 1;

  const { collections, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useMyCollections({ parentId: level?.id, enabled: visible });
  const rows = buildMovePickerRows(collections, {
    excludeId,
    currentId: currentParentId,
    depth,
    subtreeHeight,
  });
  const showTopLevel = allowTopLevel && currentParentId !== null && path.length === 0;
  // Selecting the level you are browsing ("move into <level>") needs its own row at the top.
  const levelRow = level
    ? buildMovePickerRows([level], {
        excludeId,
        currentId: currentParentId,
        depth: path.length,
        subtreeHeight,
      })[0]
    : undefined;

  const handleClose = () => {
    setPath([]);
    onClose();
  };
  const handleSelect = (target: CollectionDAO | null) => {
    setPath([]);
    onSelect(target);
  };

  return (
    <Modal
      visible={visible}
      onClose={handleClose}
      position="bottom"
      title={level ? level.name : title}
      sheetMaxHeightRatio={0.7}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        onMomentumScrollEnd={() => {
          if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
        }}
      >
        {level ? (
          <Pressable
            onPress={() => setPath((p) => p.slice(0, -1))}
            accessibilityRole="button"
            accessibilityLabel={t("collections.move.back")}
            className="cursor-pointer flex-row items-center gap-1 py-2 active:opacity-70"
          >
            <ChevronLeft size={16} color={iconColor} />
            <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
              {path.length > 1 ? path[path.length - 2].name : t("collections.move.back")}
            </Text>
          </Pressable>
        ) : null}
        {levelRow?.selectable ? (
          <Pressable
            onPress={() => handleSelect(levelRow.collection)}
            accessibilityRole="button"
            className="cursor-pointer py-3 active:opacity-70"
          >
            <Text className="font-geist-semibold text-[15px] text-ink dark:text-dk-text">
              {t("collections.move.moveHere", { name: level?.name })}
            </Text>
          </Pressable>
        ) : null}
        {showTopLevel ? (
          <Pressable
            onPress={() => handleSelect(null)}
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
        ) : rows.length === 0 && !showTopLevel ? (
          <Text className="py-4 font-geist text-sm text-gray-500 dark:text-dk-muted">
            {level ? t("collections.move.emptyLevel") : t("collections.move.empty")}
          </Text>
        ) : (
          rows.map(({ collection, selectable, canOpen }) => (
            <View key={collection.id} className="flex-row items-center">
              <Pressable
                onPress={() => handleSelect(collection)}
                disabled={!selectable}
                accessibilityRole="button"
                accessibilityLabel={collection.name}
                accessibilityState={{ disabled: !selectable }}
                className={`min-w-0 flex-1 cursor-pointer flex-row items-center gap-3 py-2.5 active:opacity-70 ${
                  selectable ? "" : "opacity-40"
                }`}
              >
                <CollectionCover
                  images={collection.cover_images}
                  title={collection.name}
                  variant="thumb"
                />
                <View className="min-w-0 flex-1">
                  <View className="flex-row items-center gap-1">
                    {collection.privacy === "Private" ? <Lock size={13} color={iconColor} /> : null}
                    <Text
                      numberOfLines={1}
                      className="min-w-0 flex-1 font-geist-semibold text-[15px] text-ink dark:text-dk-text"
                    >
                      {collection.name}
                    </Text>
                  </View>
                  <Text className="font-geist text-xs text-gray-500 dark:text-dk-muted">
                    {collection.id === currentParentId
                      ? t("collections.move.currentLocation")
                      : t("collections.card.itemCount", { count: collection.item_count })}
                  </Text>
                </View>
              </Pressable>
              {canOpen ? (
                <Pressable
                  onPress={() => setPath((p) => [...p, collection])}
                  accessibilityRole="button"
                  accessibilityLabel={t("collections.move.openA11y", { name: collection.name })}
                  hitSlop={8}
                  className="cursor-pointer p-2 active:opacity-70"
                >
                  <ChevronRight size={18} color={iconColor} />
                </Pressable>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
    </Modal>
  );
}
