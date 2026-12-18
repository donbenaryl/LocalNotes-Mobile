import { View } from "react-native";
import { useRouter } from "expo-router";
import { BusinessCardDetailed } from "@/components/ui/BusinessCardDetailed";
import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { PickCard } from "@/components/PageComponents/Profile/PickCard";
import type { CollectionItemDAO } from "@/http/collection-api/types";
import { buildCollectionHref, type CollectionOrigin } from "@/utils/collectionMenu";
import { CollectionCard } from "./CollectionCard";
import { useCollectionItemMenu } from "./useCollectionItemMenu";

interface CollectionItemCardProps {
  /** The collection currently open (source of remove/move). */
  collectionId: string;
  entry: CollectionItemDAO;
  /** Owner-only actions: remove from this collection, move to another. */
  canManage: boolean;
  onRefresh: () => void;
  origin?: CollectionOrigin;
  onOpenCollection?: (collectionId: string) => void;
}

/** One member of a collection, rendered with the existing card for its type. */
export function CollectionItemCard({
  collectionId,
  entry,
  canManage,
  onRefresh,
  origin,
  onOpenCollection,
}: CollectionItemCardProps) {
  const router = useRouter();
  const { menuItems, pickerSheet } = useCollectionItemMenu({
    collectionId,
    entryId: entry.id,
    canManage,
  });

  return (
    <View className="gap-2">
      {entry.item_type === "pick" ? (
        <PickCard data={entry.item} onRefresh={onRefresh} extraMenuItems={menuItems} />
      ) : entry.item_type === "list" ? (
        <ListCardDetailed list={entry.item} extraMenuItems={menuItems} />
      ) : entry.item_type === "business" ? (
        <BusinessCardDetailed business={entry.item} extraMenuItems={menuItems} />
      ) : (
        <View className="flex-row">
          <View className="w-1/2">
            <CollectionCard
              collection={entry.item}
              extraMenuItems={menuItems}
              onPress={() =>
                onOpenCollection
                  ? onOpenCollection(entry.item.id)
                  : router.push(buildCollectionHref(entry.item.id, origin))
              }
            />
          </View>
        </View>
      )}
      {pickerSheet}
    </View>
  );
}
