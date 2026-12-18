import { useCallback } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "@/components/ui/PageHeader";
import { useContentBottomInset } from "@/hooks/useContentBottomInset";
import { useCollectionDetailModel } from "@/hooks/useCollectionDetailModel";
import type { CollectionOrigin } from "@/utils/collectionMenu";
import { CollectionDetailContent } from "./CollectionDetailContent";
import { CollectionHeaderMenu } from "./CollectionHeaderMenu";

/** Distance from the bottom (px) at which the next page starts loading. */
const LOAD_MORE_DISTANCE = 400;

/**
 * Stand-alone collection detail route (Profile, cold-start links). It renders no footer: the
 * in-app flow lives inside Saved > Collections, which uses the shared (tabs) footer.
 */
export function CollectionDetailScreen() {
  const router = useRouter();
  const { collectionId, from } = useLocalSearchParams<{
    collectionId: string;
    from?: string;
  }>();
  const origin: CollectionOrigin | undefined = from === "profile" ? "profile" : undefined;
  const contentBottomInset = useContentBottomInset(false);

  const model = useCollectionDetailModel(collectionId);
  const { collection, loadMore, hasMore, isLoadingMore } = model;

  const handleScroll = useCallback(
    ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!hasMore || isLoadingMore) return;
      const { contentOffset, layoutMeasurement, contentSize } = nativeEvent;
      if (contentOffset.y + layoutMeasurement.height >= contentSize.height - LOAD_MORE_DISTANCE) {
        loadMore();
      }
    },
    [hasMore, isLoadingMore, loadMore],
  );

  return (
    <SafeAreaView edges={[]} className="flex-1 bg-page dark:bg-dk-page">
      <PageHeader
        title={collection?.name}
        rightChild={
          collection ? (
            <CollectionHeaderMenu collection={collection} onDeleted={() => router.back()} />
          ) : undefined
        }
      />
      {model.detail.isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: contentBottomInset,
            paddingTop: 8,
          }}
          refreshControl={
            <RefreshControl refreshing={model.isRefetching} onRefresh={model.refresh} />
          }
          onScroll={handleScroll}
          scrollEventThrottle={100}
        >
          <CollectionDetailContent collectionId={collectionId} model={model} origin={origin} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
