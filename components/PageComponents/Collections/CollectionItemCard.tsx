import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { FolderInput, X } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { BusinessCardDetailed } from "@/components/ui/BusinessCardDetailed";
import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { PickCard } from "@/components/PageComponents/Profile/PickCard";
import { toast } from "@/components/ui/Toast";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { useCollectionMutations } from "@/hooks/useCollectionMutations";
import type { CollectionDAO, CollectionItemDAO } from "@/http/collection-api/types";
import { CollectionCard } from "./CollectionCard";
import { CollectionPickerSheet } from "./CollectionPickerSheet";

interface CollectionItemCardProps {
  /** The collection currently open (source of remove/move). */
  collectionId: string;
  entry: CollectionItemDAO;
  /** Owner-only actions: remove from this collection, move to another. */
  canManage: boolean;
  onRefresh: () => void;
}

/** One member of a collection, rendered with the existing card for its type. */
export function CollectionItemCard({
  collectionId,
  entry,
  canManage,
  onRefresh,
}: CollectionItemCardProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const { removeItem, moveItem } = useCollectionMutations();
  const [moving, setMoving] = useState(false);

  const handleRemove = async () => {
    try {
      await removeItem.mutateAsync({ collectionId, collectionItemId: entry.id });
      toast.success(t("collections.item.removed"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("collections.errors.removeItem"));
    }
  };

  const handleMove = async (target: CollectionDAO | null) => {
    if (!target) return;
    try {
      await moveItem.mutateAsync({ collectionId, item_id: entry.id, destination: target.id });
      setMoving(false);
      toast.success(t("collections.move.moved", { name: target.name }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("collections.errors.moveItem"));
    }
  };

  return (
    <View className="gap-2">
      {entry.item_type === "pick" ? (
        <PickCard data={entry.item} onRefresh={onRefresh} />
      ) : entry.item_type === "list" ? (
        <ListCardDetailed list={entry.item} />
      ) : entry.item_type === "business" ? (
        <BusinessCardDetailed business={entry.item} />
      ) : (
        <View className="flex-row">
          <View className="w-1/2">
            <CollectionCard
              collection={entry.item}
              onPress={() =>
                router.push({
                  pathname: "/collections/[collectionId]",
                  params: { collectionId: entry.item.id },
                })
              }
            />
          </View>
        </View>
      )}
      {canManage ? (
        <View className="flex-row justify-end gap-4 px-1">
          <Pressable
            onPress={() => setMoving(true)}
            disabled={moveItem.isPending}
            accessibilityRole="button"
            className="cursor-pointer flex-row items-center gap-1.5 py-1"
          >
            <FolderInput size={14} color={iconColor} />
            <Text className="font-geist text-xs text-ink dark:text-dk-text">
              {t("collections.item.move")}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void handleRemove()}
            disabled={removeItem.isPending}
            accessibilityRole="button"
            className="cursor-pointer flex-row items-center gap-1.5 py-1"
          >
            <X size={14} color={iconColor} />
            <Text className="font-geist text-xs text-ink dark:text-dk-text">
              {t("collections.item.remove")}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {canManage ? (
        <CollectionPickerSheet
          visible={moving}
          title={t("collections.move.itemTitle")}
          currentParentId={collectionId}
          onClose={() => setMoving(false)}
          onSelect={(target) => void handleMove(target)}
        />
      ) : null}
    </View>
  );
}
