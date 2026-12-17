import { useCallback } from "react";
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Lock } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { useCollectionDetail } from "@/hooks/useCollectionDetail";
import { useCollectionItems } from "@/hooks/useCollectionItems";
import type { CollectionItemDAO } from "@/http/collection-api/types";
import { CollectionItemCard } from "./CollectionItemCard";
import { CollectionMenu } from "./CollectionMenu";
import { CollectionViewerMenu } from "./CollectionViewerMenu";
import { canShareCollection } from "@/utils/collectionMenu";

/** Collection detail: header (name, lock, count, owner menu) and the mixed feed of members. */
export function CollectionDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const { collectionId } = useLocalSearchParams<{ collectionId: string }>();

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

  const collection = detail.data;
  const isOwner = collection?.is_owner ?? false;

  const handleRefresh = useCallback(() => {
    void detail.refetch();
    void refetch();
  }, [detail, refetch]);

  const renderItem = useCallback(
    ({ item }: { item: CollectionItemDAO }) => (
      <CollectionItemCard
        collectionId={collectionId}
        entry={item}
        canManage={isOwner}
        onRefresh={handleRefresh}
      />
    ),
    [collectionId, isOwner, handleRefresh],
  );

  if (detail.isPending) {
    return (
      <SafeAreaView edges={["bottom"]} className="flex-1 bg-page dark:bg-dk-page">
        <PageHeader />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      </SafeAreaView>
    );
  }

  if (detail.isError || !collection) {
    return (
      <SafeAreaView edges={["bottom"]} className="flex-1 bg-page dark:bg-dk-page">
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
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-page dark:bg-dk-page">
      <PageHeader
        title={collection.name}
        rightChild={
          isOwner ? (
            <CollectionMenu collection={collection} onDeleted={() => router.back()} />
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
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, paddingTop: 8 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={handleRefresh} />}
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
        }}
        ListHeaderComponent={
          <View className="mb-4 flex-row items-center gap-2">
            {collection.privacy === "Private" ? (
              <Lock
                size={14}
                color={iconColor}
                accessibilityLabel={t("collections.card.privateA11y")}
              />
            ) : null}
            <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
              {t("collections.card.itemCount", { count: collection.item_count })}
              {!isOwner ? ` · ${t("collections.detail.by", { name: collection.owner.name })}` : ""}
            </Text>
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
          ) : (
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
    </SafeAreaView>
  );
}
