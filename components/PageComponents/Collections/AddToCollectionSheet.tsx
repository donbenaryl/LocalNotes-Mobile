import { useMemo, useState } from "react";
import { Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";
import { SavedSectionState } from "@/components/PageComponents/Saved/SavedSectionState";
import { useAddSavedToCollection } from "@/hooks/useAddSavedToCollection";
import { useCollectionMutations } from "@/hooks/useCollectionMutations";
import type { CollectionDetailDAO, CollectionItemType } from "@/http/collection-api/types";
import { getAndroidSheetBottomInset } from "@/utils/androidSheetInset";
import { showAddedToCollectionToast } from "@/utils/savedToast";
import { AddToCollectionRow, type AddCandidateRow } from "./AddToCollectionRow";

type AddTab = "picks" | "lists" | "businesses" | "collections";

const TAB_TYPE: Record<AddTab, CollectionItemType> = {
  collections: "collection",
  lists: "list",
  picks: "pick",
  businesses: "business",
};

interface AddToCollectionSheetProps {
  visible: boolean;
  collection: CollectionDetailDAO;
  onClose: () => void;
}

/** Bottom sheet listing the user's saved items that are not yet in `collection`, with + to add. */
export function AddToCollectionSheet({ visible, collection, onClose }: AddToCollectionSheetProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const bottomInset = getAndroidSheetBottomInset(Platform.OS, insets.bottom);
  const [tab, setTab] = useState<AddTab>("collections");
  const [addingId, setAddingId] = useState<string | null>(null);
  const { addItem } = useCollectionMutations();
  const data = useAddSavedToCollection(collection.id, visible);

  const rows = useMemo<Record<AddTab, AddCandidateRow[]>>(
    () => ({
      picks: data.picks.items.map((pick) => ({
        id: pick.id,
        title: pick.business_name || pick.others_name || pick.description,
        subtitle: pick.business_name ? pick.description : null,
        imageUrl: pick.images[0]?.url ?? pick.video?.thumbnail_url ?? null,
      })),
      lists: data.lists.items.map((list) => ({
        id: list.id,
        title: list.name,
        subtitle: t("collections.add.listMeta", { count: list.items?.length ?? 0 }),
        imageUrl: list.image_url ?? null,
      })),
      businesses: data.businesses.items.map((business) => ({
        id: business.id,
        title: business.name,
        subtitle: business.business_type || null,
        imageUrl: business.logo || null,
      })),
      collections: data.collections.items.map((item) => ({
        id: item.id,
        title: item.name,
        subtitle: t("collections.card.itemCount", { count: item.item_count }),
        coverImages: item.cover_images,
      })),
    }),
    [data.picks.items, data.lists.items, data.businesses.items, data.collections.items, t],
  );

  const state = data[tab];
  const current = rows[tab];
  const label = (key: AddTab, count: number, pending: boolean) =>
    `${t(`collections.add.tabs.${key}`)}${pending ? "" : ` (${count})`}`;

  const handleAdd = async (id: string) => {
    if (addingId) return;
    setAddingId(id);
    try {
      await addItem.mutateAsync({
        collectionId: collection.id,
        item_type: TAB_TYPE[tab],
        item_id: id,
      });
      showAddedToCollectionToast(collection.name, t);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("collections.errors.addItem"));
    } finally {
      setAddingId(null);
    }
  };

  const hasMore = "hasNextPage" in state && state.hasNextPage && !state.isFetchingNextPage;

  return (
    <Modal visible={visible} onClose={onClose} position="bottom" sheetMaxHeightRatio={0.8}>
      <View className="mb-3 min-w-0">
        <Text
          numberOfLines={1}
          className="font-geist-bold text-xl text-gray-900 dark:text-dk-text"
        >
          {t("collections.add.title", { name: collection.name })}
        </Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3 grow-0">
        <Toggle
          value={tab}
          onChange={setTab}
          options={(Object.keys(TAB_TYPE) as AddTab[]).map((key) => ({
            value: key,
            label: label(key, rows[key].length, data[key].isPending),
          }))}
        />
      </ScrollView>
      <ScrollView
        showsVerticalScrollIndicator={false}
        onMomentumScrollEnd={() => {
          if (hasMore && "fetchNextPage" in state) state.fetchNextPage();
        }}
      >
        <SavedSectionState
          isPending={state.isPending}
          isError={state.isError}
          isEmpty={current.length === 0}
          onRetry={state.refetch}
          emptyTitle={t("collections.add.emptyTitle")}
          emptyDescription={t("collections.add.emptyDescription")}
          errorMessage={t("collections.errors.load")}
        >
          {current.map((row) => (
            <AddToCollectionRow
              key={row.id}
              row={row}
              adding={addingId === row.id}
              disabled={addingId !== null}
              onAdd={(id) => void handleAdd(id)}
            />
          ))}
        </SavedSectionState>
        {bottomInset > 0 ? <View style={{ height: bottomInset }} /> : null}
      </ScrollView>
    </Modal>
  );
}
