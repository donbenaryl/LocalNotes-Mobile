import { useEffect } from "react";
import { BackHandler, Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import {
  useRegisterSectionInfiniteScroll,
  useRegisterSectionPullToRefresh,
  useSectionPullToRefresh,
} from "@/components/ui/SectionPullToRefreshContext";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { useCollectionDetailModel } from "@/hooks/useCollectionDetailModel";
import { useSavedCollectionViewStore } from "@/stores/useSavedCollectionViewStore";
import { CollectionBreadcrumb } from "./CollectionBreadcrumb";
import { CollectionDetailContent } from "./CollectionDetailContent";
import { CollectionHeaderMenu } from "./CollectionHeaderMenu";

interface SavedCollectionDetailProps {
  collectionId: string;
}

/** Collection detail rendered inside Saved > Collections, so the shared (tabs) footer stays the only one. */
export function SavedCollectionDetail({ collectionId }: SavedCollectionDetailProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const open = useSavedCollectionViewStore((s) => s.open);
  const close = useSavedCollectionViewStore((s) => s.close);
  const model = useCollectionDetailModel(collectionId);
  const { collection } = model;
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
    <View className="px-4">
      <View className="mb-2 flex-row items-center gap-2">
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={t("common.goBack")}
          hitSlop={8}
          className="cursor-pointer active:opacity-70"
        >
          <ChevronLeft size={24} color={iconColor} />
        </Pressable>
        {collection ? (
          <View className="min-w-0 flex-1">
            <CollectionBreadcrumb
              ancestors={collection.breadcrumb}
              currentName={collection.name}
              onOpenCollection={open}
              alwaysShowCurrent
              className="mb-0"
            />
          </View>
        ) : (
          <View className="flex-1" />
        )}
        {collection ? <CollectionHeaderMenu collection={collection} onDeleted={close} /> : null}
      </View>
      <CollectionDetailContent
        collectionId={collectionId}
        model={model}
        onOpenCollection={open}
        showBreadcrumb={false}
      />
    </View>
  );
}
