import { useState, type ReactNode } from "react";
import { ActivityIndicator, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { getAndroidSheetBottomInset } from "@/utils/androidSheetInset";
import { Modal } from "@/components/ui/Modal";
import { useCollectionMembership } from "@/hooks/useCollectionMembership";
import { useCollectionMutations } from "@/hooks/useCollectionMutations";
import { NESTED_COLLECTIONS_ENABLED, canCreateInside, canNestUnder } from "@/utils/collectionMenu";
import { toast } from "@/components/ui/Toast";
import type { PendingCollectionItem } from "@/stores/useSaveToCollectionStore";
import type { CollectionMembershipDAO } from "@/http/collection-api/types";
import { CollectionRow } from "./CollectionRow";
import { CreateCollectionRow } from "./CreateCollectionRow";
import { SaveToCollectionHeader } from "./SaveToCollectionHeader";
import { getSheetHeader } from "@/utils/collectionSheetHeader";

interface SaveToCollectionSheetProps {
  /** The saved item to file; the sheet is visible while this is set. */
  item: PendingCollectionItem | null;
  onClose: () => void;
  /** Opens the create-collection sheet; `parent` is the opened level (omitted at the root). */
  onCreateNew: (parent?: { id: string; name: string }) => void;
  /** Fires after an item is added, so the caller can show "Saved to <name>". */
  onAdded?: (collection: CollectionMembershipDAO) => void;
  /** Rendered inside the sheet's modal tree, so nested modals present on top of it. */
  children?: ReactNode;
}

export function SaveToCollectionSheet({
  item,
  onClose,
  onCreateNew,
  onAdded,
  children,
}: SaveToCollectionSheetProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const bottomInset = getAndroidSheetBottomInset(Platform.OS, insets.bottom);
  const [addingId, setAddingId] = useState<string | null>(null);
  // Opened levels; empty means the root collections. Reset whenever the item changes or closes.
  const itemKey = item ? `${item.type}:${item.id}` : null;
  const [nav, setNav] = useState<{ key: string | null; path: CollectionMembershipDAO[] }>({
    key: itemKey,
    path: [],
  });
  if (nav.key !== itemKey) setNav({ key: itemKey, path: [] });
  const path = nav.key === itemKey ? nav.path : [];
  const setPath = (update: (prev: CollectionMembershipDAO[]) => CollectionMembershipDAO[]) =>
    setNav((n) => ({ key: n.key, path: update(n.path) }));
  const level = path[path.length - 1];
  const levelDepth = path.length;
  const { collections, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useCollectionMembership(item?.type, item?.id, Boolean(item), level?.id);
  // Rows sit one level below the opened level; they open only if their children still fit.
  const canOpenRows = NESTED_COLLECTIONS_ENABLED && canNestUnder(levelDepth + 2, 0);
  const canCreateHere = levelDepth === 0 || canCreateInside(levelDepth);
  const { addItem } = useCollectionMutations();

  const handleAdd = async (collection: CollectionMembershipDAO) => {
    if (!item || addingId) return;
    setAddingId(collection.id);
    try {
      await addItem.mutateAsync({
        collectionId: collection.id,
        item_type: item.type,
        item_id: item.id,
      });
      onAdded?.(collection);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("collections.errors.addItem"));
    } finally {
      setAddingId(null);
    }
  };

  return (
    <Modal
      visible={Boolean(item)}
      onClose={onClose}
      position="bottom"
      sheetMaxHeightRatio={0.8}
    >
      <SaveToCollectionHeader
        header={getSheetHeader(level, item?.preview)}
        onBack={level ? () => setPath((p) => p.slice(0, -1)) : undefined}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        onMomentumScrollEnd={() => {
          if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
        }}
      >
        {canCreateHere ? (
          <CreateCollectionRow
            onPress={() => onCreateNew(level ? { id: level.id, name: level.name } : undefined)}
          />
        ) : null}
        {isPending ? (
          <View className="items-center py-6">
            <ActivityIndicator />
          </View>
        ) : isError ? (
          <Text className="py-4 text-center font-geist text-sm text-gray-500 dark:text-dk-muted">
            {t("collections.errors.load")}
          </Text>
        ) : (
          collections.map((collection) => (
            <CollectionRow
              key={collection.id}
              collection={collection}
              adding={addingId === collection.id}
              onAdd={handleAdd}
              onOpen={canOpenRows ? (c) => setPath((p) => [...p, c]) : undefined}
            />
          ))
        )}
        {!isPending && !isError && collections.length === 0 ? (
          <Text className="pb-2 font-geist text-sm text-gray-500 dark:text-dk-muted">
            {level
              ? t("collections.sheet.emptyLevel", { name: level.name })
              : t("collections.sheet.empty")}
          </Text>
        ) : null}
        {bottomInset > 0 ? <View style={{ height: bottomInset }} /> : null}
      </ScrollView>
      {children}
    </Modal>
  );
}
