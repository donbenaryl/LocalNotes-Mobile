import { useMemo, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { BusinessCardDetailed } from "@/components/ui/BusinessCardDetailed";
import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { HomePicksGrid } from "@/components/ui/HomePicksGrid";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { useCreateCollectionStore } from "@/stores/useCreateCollectionStore";
import type { CollectionDetailModel } from "@/hooks/useCollectionDetailModel";
import type { CollectionItemDAO } from "@/http/collection-api/types";
import type { ListItemPublic } from "@/http/list-api/types";
import { CollectionBreadcrumb } from "./CollectionBreadcrumb";
import { CollectionHeader } from "./CollectionHeader";
import { CollectionItemCard } from "./CollectionItemCard";
import { CollectionPickEntry } from "./CollectionPickEntry";
import { CollectionSection } from "./CollectionSection";
import { useCollectionItemMenu } from "./useCollectionItemMenu";
import { CollectionsEmptyState } from "./CollectionsEmptyState";
import { CollectionChildTile } from "./CollectionChildTile";
import {
  NESTED_COLLECTIONS_ENABLED,
  canCreateInside,
  type CollectionOrigin,
} from "@/utils/collectionMenu";
import { splitColumns } from "@/utils/masonry";
import {
  CHILDREN_ROW_SIZE,
  COLLECTION_SECTION_ROW_SIZE,
  mergeCollectionTiles,
  groupCollectionItems,
  hiddenCount,
  visibleEntries,
  type CollectionSectionKey,
  type CollectionTile,
} from "@/utils/collectionSections";

type SectionRow =
  | { key: CollectionSectionKey; entries: CollectionItemDAO[] }
  | { key: "collections"; tiles: CollectionTile[] };

type ExpandedKey = CollectionSectionKey | "collections";

type EntryOf<T extends CollectionItemDAO["item_type"]> = Extract<
  CollectionItemDAO,
  { item_type: T }
>;

const COLLAPSED: Record<ExpandedKey, boolean> = {
  picks: false,
  lists: false,
  businesses: false,
  collections: false,
};

const tileKey = (tile: CollectionTile) =>
  tile.kind === "child" ? `child-${tile.collection.id}` : `entry-${tile.entry.id}`;

/** A list or business row: owns its menu hook so Move/Remove state stays per item. */
function MemberRow({
  collectionId,
  entry,
  canManage,
}: {
  collectionId: string;
  entry: EntryOf<"list"> | EntryOf<"business">;
  canManage: boolean;
}) {
  const { menuItems, pickerSheet } = useCollectionItemMenu({
    collectionId,
    entryId: entry.id,
    canManage,
  });
  return (
    <View>
      {entry.item_type === "list" ? (
        <ListCardDetailed list={entry.item} extraMenuItems={menuItems} />
      ) : (
        <BusinessCardDetailed business={entry.item} extraMenuItems={menuItems} />
      )}
      {pickerSheet}
    </View>
  );
}

interface CollectionDetailContentProps {
  collectionId: string;
  model: CollectionDetailModel;
  origin?: CollectionOrigin;
  /** Open a sub-collection / ancestor in place; omit to push the detail route. */
  onOpenCollection?: (collectionId: string) => void;
  /** Hide when the host already shows the breadcrumb in its own header. */
  showBreadcrumb?: boolean;
}

/** Collection detail body (breadcrumb, sections, empty states). Scroll-agnostic: the host owns scrolling. */
export function CollectionDetailContent({
  collectionId,
  model,
  origin,
  onOpenCollection,
  showBreadcrumb = true,
}: CollectionDetailContentProps) {
  const { t } = useTranslation();
  const openCreate = useCreateCollectionStore((s) => s.open);
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const { detail, collection, items, itemsPending, itemsError, children, refresh } = model;

  const isOwner = collection?.is_owner ?? false;
  const canAddInside =
    NESTED_COLLECTIONS_ENABLED && isOwner && collection ? canCreateInside(collection.depth) : false;
  const isEmpty = !itemsPending && !itemsError && items.length === 0 && children.length === 0;

  const [expanded, setExpanded] = useState(COLLAPSED);
  const [expandedFor, setExpandedFor] = useState(collectionId);
  if (expandedFor !== collectionId) {
    setExpandedFor(collectionId);
    setExpanded(COLLAPSED);
  }
  const toggleSection = (key: ExpandedKey) =>
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  const sections = useMemo((): SectionRow[] => {
    const grouped = groupCollectionItems(items);
    const rows: SectionRow[] = [];
    if (grouped.picks.length > 0) rows.push({ key: "picks", entries: grouped.picks });
    if (grouped.lists.length > 0) rows.push({ key: "lists", entries: grouped.lists });
    if (grouped.businesses.length > 0)
      rows.push({ key: "businesses", entries: grouped.businesses });
    const tiles = mergeCollectionTiles(children, grouped.collections);
    if (tiles.length > 0) rows.push({ key: "collections", tiles });
    return rows;
  }, [items, children]);

  const renderSection = (section: SectionRow) => {
    if (section.key === "collections") {
      const visible = visibleEntries(section.tiles, CHILDREN_ROW_SIZE, expanded.collections);
      return (
        <CollectionSection
          title={t("collections.detail.subCollections")}
          hiddenCount={hiddenCount(section.tiles.length, CHILDREN_ROW_SIZE)}
          expanded={expanded.collections}
          onToggle={() => toggleSection("collections")}
        >
          <View className="flex-row gap-3">
            {splitColumns(visible).map((column, columnIndex) => (
              <View key={columnIndex} className="min-w-0 flex-1 gap-3">
                {column.map((tile) => (
                  <View key={tileKey(tile)} className="flex-row">
                    {tile.kind === "child" ? (
                      <CollectionChildTile
                        collection={tile.collection}
                        origin={origin}
                        onOpenCollection={onOpenCollection}
                      />
                    ) : (
                      <View className="min-w-0 flex-1">
                        <CollectionItemCard
                          collectionId={collectionId}
                          entry={tile.entry}
                          canManage={isOwner}
                          onRefresh={refresh}
                          origin={origin}
                          onOpenCollection={onOpenCollection}
                        />
                      </View>
                    )}
                  </View>
                ))}
              </View>
            ))}
          </View>
        </CollectionSection>
      );
    }

    const key = section.key;
    const rowSize = COLLECTION_SECTION_ROW_SIZE[key];
    const isExpanded = expanded[key];
    const shown = visibleEntries(section.entries, rowSize, isExpanded);

    return (
      <CollectionSection
        title={t(`collections.detail.sections.${key}`)}
        hiddenCount={hiddenCount(section.entries.length, rowSize)}
        expanded={isExpanded}
        onToggle={() => toggleSection(key)}
      >
        {key === "picks" ? (
          <HomePicksGrid
            picks={(shown as EntryOf<"pick">[]).map((entry) => entry.item)}
            onRefresh={refresh}
            windowed={false}
            renderPick={(pick: ListItemPublic) => {
              const entry = (section.entries as EntryOf<"pick">[]).find(
                (candidate) => candidate.item.id === pick.id,
              );
              return entry ? (
                <CollectionPickEntry
                  key={entry.id}
                  collectionId={collectionId}
                  entry={entry}
                  canManage={isOwner}
                  onRefresh={refresh}
                />
              ) : null;
            }}
          />
        ) : (
          <View className="gap-4">
            {(shown as (EntryOf<"list"> | EntryOf<"business">)[]).map((entry) => (
              <MemberRow
                key={entry.id}
                collectionId={collectionId}
                entry={entry}
                canManage={isOwner}
              />
            ))}
          </View>
        )}
      </CollectionSection>
    );
  };

  if (detail.isPending) {
    return (
      <View className="items-center py-12">
        <ActivityIndicator />
      </View>
    );
  }

  if (detail.isError || !collection) {
    return (
      <View className="items-center justify-center gap-4 px-6 py-12">
        <Text className="text-center font-geist text-sm text-gray-500 dark:text-dk-muted">
          {t("collections.detail.notFound")}
        </Text>
        <LocalNotesButton
          label={t("collections.detail.retry")}
          onPress={() => void detail.refetch()}
          variant="dark"
          size="sm"
          isWidthFull={false}
        />
      </View>
    );
  }

  const createInside = canAddInside
    ? () => openCreate({ parentId: collection.id, parentName: collection.name })
    : undefined;

  return (
    <View>
      <View className="mb-4">
        {!isEmpty && createInside ? (
          <View className="mt-2 flex-row justify-end">
            <LocalNotesButton
              label={t("collections.detail.newInside")}
              onPress={createInside}
              variant="light"
              size="sm"
              isWidthFull={false}
              leftIcon={<Plus size={16} color={iconColor} />}
            />
          </View>
        ) : null}
        {showBreadcrumb ? (
          <CollectionBreadcrumb
            ancestors={collection.breadcrumb}
            currentName={collection.name}
            origin={origin}
            onOpenCollection={onOpenCollection}
          />
        ) : null}
      </View>

      <CollectionHeader collection={collection} />

      {sections.length > 0 ? (
        <View className="gap-6">
          {sections.map((section) => (
            <View key={section.key}>{renderSection(section)}</View>
          ))}
        </View>
      ) : itemsPending ? (
        <View className="items-center py-12">
          <ActivityIndicator />
        </View>
      ) : itemsError ? (
        <Text className="py-12 text-center font-geist text-sm text-red-500">
          {t("collections.errors.load")}
        </Text>
      ) : (
        <CollectionsEmptyState
          title={t("collections.detail.emptyTitle")}
          description={t("collections.detail.emptyDescription")}
          createLabel={t("collections.detail.newInside")}
          onCreate={createInside}
        />
      )}

      {model.isLoadingMore ? (
        <View className="items-center py-4">
          <ActivityIndicator />
        </View>
      ) : null}
    </View>
  );
}
