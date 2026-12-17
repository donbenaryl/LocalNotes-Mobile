import { View } from "react-native";
import { PickCard } from "@/components/PageComponents/Profile/PickCard";
import type { CollectionItemDAO } from "@/http/collection-api/types";
import { useCollectionItemMenu } from "./useCollectionItemMenu";

interface CollectionPickEntryProps {
  collectionId: string;
  entry: Extract<CollectionItemDAO, { item_type: "pick" }>;
  canManage: boolean;
  onRefresh: () => void;
}

/** A pick inside the masonry grid, with the collection Move / Remove menu. */
export function CollectionPickEntry({
  collectionId,
  entry,
  canManage,
  onRefresh,
}: CollectionPickEntryProps) {
  const { menuItems, pickerSheet } = useCollectionItemMenu({
    collectionId,
    entryId: entry.id,
    canManage,
  });

  return (
    <View>
      <PickCard data={entry.item} onRefresh={onRefresh} extraMenuItems={menuItems} />
      {pickerSheet}
    </View>
  );
}
