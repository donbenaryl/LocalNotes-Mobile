import { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Lock, Plus } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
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
import { CollectionItemCard } from "./CollectionItemCard";
import { CollectionsGrid } from "./CollectionsGrid";
import { CollectionMenu } from "./CollectionMenu";
import { CollectionViewerMenu } from "./CollectionViewerMenu";
import { canCreateInside, canShareCollection, type CollectionOrigin } from "@/utils/collectionMenu";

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
  const origin: CollectionOrigin | undefined = from === "profile" ? "profile" : undefined;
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
  const canAddInside = isOwner && collection ? canCreateInside(collection.depth) : false;

  const handleRefresh = useCallback(() => {
    void detail.refetch();
    void refetch();
    void childrenQuery.refetch();
  }, [detail, refetch, childrenQuery]);

  const renderItem = useCallback(
    ({ item }: { item: CollectionItemDAO }) => (
      <CollectionItemCard
        collectionId={collectionId}
        entry={item}
        canManage={isOwner}
        onRefresh={handleRefresh}
        origin={origin}
      />
    ),
    [collectionId, isOwner, handleRefresh, origin],
  );

  if (detail.isPending) {
    return (
      <SafeAreaView
        edges={[]}
        className="flex-1 bg-page dark:bg-dk-page"
      >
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
      <SafeAreaView
        edges={[]}
        className="flex-1 bg-page dark:bg-dk-page"
      >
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
        data={items}
        keyExtractor={(entry) => entry.id}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View className="h-4" />}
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
            <CollectionBreadcrumb
              ancestors={collection.breadcrumb}
              currentName={collection.name}
              origin={origin}
            />
            <View className="flex-row items-center gap-2">
              {collection.privacy === "Private" ? (
                <Lock
                  size={14}
                  color={iconColor}
                  accessibilityLabel={t("collections.card.privateA11y")}
                />
              ) : null}
              <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
                {t("collections.card.itemCount", {
                  count: collection.item_count,
                })}
                {!isOwner
                  ? ` · ${t("collections.detail.by", { name: collection.owner.name })}`
                  : ""}
              </Text>
            </View>
            {canAddInside || children.length > 0 ? (
              <View className="mt-4 gap-2">
                <View className="flex-row items-center justify-between">
                  {children.length > 0 ? (
                    <Text className="font-geist-semibold text-sm text-ink dark:text-dk-text">
                      {t("collections.detail.subCollections")}
                    </Text>
                  ) : (
                    <View />
                  )}
                  {canAddInside ? (
                    <LocalNotesButton
                      label={t("collections.detail.newInside")}
                      onPress={() =>
                        openCreate({ parentId: collection.id, parentName: collection.name })
                      }
                      variant="light"
                      size="sm"
                      isWidthFull={false}
                      leftIcon={<Plus size={16} color={iconColor} />}
                    />
                  ) : null}
                </View>
                {children.length > 0 ? <CollectionsGrid collections={children} origin={origin} /> : null}
              </View>
            ) : null}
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
            <EmptyScreen
              title={t("collections.detail.emptyTitle")}
              description={t("collections.detail.emptyDescription")}
              className="py-12"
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
