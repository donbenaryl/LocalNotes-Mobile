import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "@/components/ui/PageHeader";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { GuardedFooter } from "@/components/ui/layout/GuardedFooter";
import { useContentBottomInset } from "@/hooks/useContentBottomInset";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { useCollectionDetail } from "@/hooks/useCollectionDetail";
import { useCollectionChildren } from "@/hooks/useCollectionChildren";
import { useCollectionItems } from "@/hooks/useCollectionItems";
import { useCreateCollectionStore } from "@/stores/useCreateCollectionStore";
import type { CollectionItemDAO } from "@/http/collection-api/types";
import { CollectionBreadcrumb } from "./CollectionBreadcrumb";
import { BusinessCardDetailed } from "@/components/ui/BusinessCardDetailed";
import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { HomePicksGrid } from "@/components/ui/HomePicksGrid";
import type { ListItemPublic } from "@/http/list-api/types";
import { CollectionItemCard } from "./CollectionItemCard";
import { CollectionPickEntry } from "./CollectionPickEntry";
import { CollectionSection } from "./CollectionSection";
import { useCollectionItemMenu } from "./useCollectionItemMenu";
import { CollectionsEmptyState } from "./CollectionsEmptyState";
import { CollectionsGrid } from "./CollectionsGrid";
import { CollectionMenu } from "./CollectionMenu";
import { CollectionViewerMenu } from "./CollectionViewerMenu";
import {
  canCreateInside,
  canShareCollection,
  type CollectionOrigin,
} from "@/utils/collectionMenu";
import {
  CHILDREN_ROW_SIZE,
  COLLECTION_SECTION_ROW_SIZE,
  groupCollectionItems,
  hiddenCount,
  visibleEntries,
  type CollectionSectionKey,
} from "@/utils/collectionSections";

type SectionRow =
  | { key: CollectionSectionKey; entries: CollectionItemDAO[] }
  | { key: "collections"; entries: CollectionItemDAO[] }
  | { key: "children" };

type ExpandedKey = CollectionSectionKey | "children";

type EntryOf<T extends CollectionItemDAO["item_type"]> = Extract<
  CollectionItemDAO,
  { item_type: T }
>;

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
        <BusinessCardDetailed
          business={entry.item}
          extraMenuItems={menuItems}
        />
      )}
      {pickerSheet}
    </View>
  );
}

/** Collection detail: header (name, lock, count, owner menu) and the mixed feed of members. */
export function CollectionDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const openCreate = useCreateCollectionStore((s) => s.open);
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const { collectionId, from } = useLocalSearchParams<{
    collectionId: string;
    from?: string;
  }>();
  // Opened from Profile (a footer-less route): keep the footer off here too.
  const origin: CollectionOrigin | undefined =
    from === "profile" ? "profile" : undefined;
  const showFooter = origin !== "profile";
  const contentBottomInset = useContentBottomInset(showFooter);

  const detail = useCollectionDetail(collectionId);
  const {
    items,
    isPending: itemsPending,
    isError: itemsError,
    isRefetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useCollectionItems(collectionId);

  const childrenQuery = useCollectionChildren(collectionId);
  const { children } = childrenQuery;

  const collection = detail.data;
  const isOwner = collection?.is_owner ?? false;
  const canAddInside =
    isOwner && collection ? canCreateInside(collection.depth) : false;

  // Nothing to show yet: the empty state carries the create action, so hide header extras.
  const isEmpty =
    !itemsPending && !itemsError && items.length === 0 && children.length === 0;

  const [expanded, setExpanded] = useState<Record<ExpandedKey, boolean>>({
    picks: false,
    lists: false,
    businesses: false,
    children: false,
  });
  const [expandedFor, setExpandedFor] = useState(collectionId);
  if (expandedFor !== collectionId) {
    setExpandedFor(collectionId);
    setExpanded({
      picks: false,
      lists: false,
      businesses: false,
      children: false,
    });
  }
  const toggleSection = useCallback((key: ExpandedKey) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const sections = useMemo((): SectionRow[] => {
    const grouped = groupCollectionItems(items);
    const rows: SectionRow[] = [];
    if (grouped.picks.length > 0)
      rows.push({ key: "picks", entries: grouped.picks });
    if (grouped.lists.length > 0)
      rows.push({ key: "lists", entries: grouped.lists });
    if (grouped.businesses.length > 0)
      rows.push({ key: "businesses", entries: grouped.businesses });
    if (children.length > 0) rows.push({ key: "children" });
    if (grouped.collections.length > 0)
      rows.push({ key: "collections", entries: grouped.collections });
    return rows;
  }, [items, children.length]);

  const handleRefresh = useCallback(() => {
    void detail.refetch();
    void refetch();
    void childrenQuery.refetch();
  }, [detail, refetch, childrenQuery]);

  const renderItem = useCallback(
    ({ item: section }: { item: SectionRow }) => {
      if (section.key === "children") {
        return (
          <CollectionSection
            title={t("collections.detail.subCollections")}
            hiddenCount={hiddenCount(children.length, CHILDREN_ROW_SIZE)}
            expanded={expanded.children}
            onToggle={() => toggleSection("children")}
          >
            <CollectionsGrid
              collections={visibleEntries(
                children,
                CHILDREN_ROW_SIZE,
                expanded.children,
              )}
              origin={origin}
            />
          </CollectionSection>
        );
      }

      if (section.key === "collections") {
        return (
          <View className="gap-4">
            {section.entries.map((entry) => (
              <CollectionItemCard
                key={entry.id}
                collectionId={collectionId}
                entry={entry}
                canManage={isOwner}
                onRefresh={handleRefresh}
                origin={origin}
              />
            ))}
          </View>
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
              onRefresh={handleRefresh}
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
                    onRefresh={handleRefresh}
                  />
                ) : null;
              }}
            />
          ) : (
            <View className="gap-4">
              {(shown as (EntryOf<"list"> | EntryOf<"business">)[]).map(
                (entry) => (
                  <MemberRow
                    key={entry.id}
                    collectionId={collectionId}
                    entry={entry}
                    canManage={isOwner}
                  />
                ),
              )}
            </View>
          )}
        </CollectionSection>
      );
    },
    [
      collectionId,
      isOwner,
      handleRefresh,
      origin,
      expanded,
      t,
      toggleSection,
      children,
    ],
  );

  if (detail.isPending) {
    return (
      <SafeAreaView edges={[]} className="flex-1 bg-page dark:bg-dk-page">
        <PageHeader />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
        {showFooter ? <GuardedFooter /> : null}
      </SafeAreaView>
    );
  }

  if (detail.isError || !collection) {
    return (
      <SafeAreaView edges={[]} className="flex-1 bg-page dark:bg-dk-page">
        <PageHeader />
        <View className="flex-1 items-center justify-center gap-4 px-6">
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
        {showFooter ? <GuardedFooter /> : null}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={[]} className="flex-1 bg-page dark:bg-dk-page">
      <PageHeader
        title={collection.name}
        rightChild={
          isOwner ? (
            <CollectionMenu
              collection={collection}
              height={collection.height}
              onDeleted={() => router.back()}
            />
          ) : canShareCollection(collection) ? (
            <CollectionViewerMenu collection={collection} />
          ) : undefined
        }
      />
      <FlatList
        data={sections}
        keyExtractor={(section) => section.key}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View className="h-6" />}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: contentBottomInset,
          paddingTop: 8,
        }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={handleRefresh} />
        }
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
          if (childrenQuery.hasNextPage && !childrenQuery.isFetchingNextPage) {
            void childrenQuery.fetchNextPage();
          }
        }}
        ListHeaderComponent={
          <View className="mb-4">
            {!isEmpty && canAddInside ? (
              <View className="mt-2 flex-row justify-end">
                <LocalNotesButton
                  label={t("collections.detail.newInside")}
                  onPress={() =>
                    openCreate({
                      parentId: collection.id,
                      parentName: collection.name,
                    })
                  }
                  variant="light"
                  size="sm"
                  isWidthFull={false}
                  leftIcon={<Plus size={16} color={iconColor} />}
                />
              </View>
            ) : null}
            <CollectionBreadcrumb
              ancestors={collection.breadcrumb}
              currentName={collection.name}
              origin={origin}
            />
          </View>
        }
        ListEmptyComponent={
          itemsPending ? (
            <View className="items-center py-12">
              <ActivityIndicator />
            </View>
          ) : itemsError ? (
            <Text className="py-12 text-center font-geist text-sm text-red-500">
              {t("collections.errors.load")}
            </Text>
          ) : children.length > 0 ? undefined : (
            <CollectionsEmptyState
              title={t("collections.detail.emptyTitle")}
              description={t("collections.detail.emptyDescription")}
              createLabel={t("collections.detail.newInside")}
              onCreate={
                canAddInside
                  ? () =>
                      openCreate({
                        parentId: collection.id,
                        parentName: collection.name,
                      })
                  : undefined
              }
            />
          )
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View className="items-center py-4">
              <ActivityIndicator />
            </View>
          ) : undefined
        }
      />
      {showFooter ? <GuardedFooter /> : null}
    </SafeAreaView>
  );
}
