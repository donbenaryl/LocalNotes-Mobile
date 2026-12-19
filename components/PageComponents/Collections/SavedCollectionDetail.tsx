import { useEffect } from "react";
import { BackHandler, View } from "react-native";
import {
  useRegisterSectionInfiniteScroll,
  useRegisterSectionPullToRefresh,
  useSectionPullToRefresh,
} from "@/components/ui/SectionPullToRefreshContext";
import { useCollectionDetailModel } from "@/hooks/useCollectionDetailModel";
import { useSavedCollectionViewStore } from "@/stores/useSavedCollectionViewStore";
import { CollectionDetailContent } from "./CollectionDetailContent";

interface SavedCollectionDetailProps {
  collectionId: string;
}

/** Collection detail rendered inside Saved > Collections, so the shared (tabs) footer stays the only one. Swipe-back is provided by SwipeBackView in MainSaved. */
export function SavedCollectionDetail({ collectionId }: SavedCollectionDetailProps) {
  const open = useSavedCollectionViewStore((s) => s.open);
  const close = useSavedCollectionViewStore((s) => s.close);
  const model = useCollectionDetailModel(collectionId);
  const { scrollToY } = useSectionPullToRefresh();

  // Drilling into a sub-collection starts at the top.
  useEffect(() => {
    scrollToY(0);
  }, [collectionId, scrollToY]);

  useRegisterSectionPullToRefresh("saved", model.refresh, model.isRefetching);
  useRegisterSectionInfiniteScroll(
    "saved",
    model.loadMore,
    model.hasMore,
    model.isLoadingMore,
  );

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, [close]);

  return (
    <View>
      <View className="px-4 pt-2">
        <CollectionDetailContent
          collectionId={collectionId}
          model={model}
          onOpenCollection={open}
          showBreadcrumb={false}
        />
      </View>
    </View>
  );
}
