import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react-native";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { SavedSectionState } from "@/components/PageComponents/Saved/SavedSectionState";
import { CollectionsEmptyState } from "./CollectionsEmptyState";
import { CollectionsGrid } from "./CollectionsGrid";
import { CollectionsGridSkeleton } from "./CollectionsGridSkeleton";
import { useCreateCollectionStore } from "@/stores/useCreateCollectionStore";
import type { CollectionDAO } from "@/http/collection-api/types";

interface CollectionsTabProps {
  collections: CollectionDAO[];
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  onOpenCollection: (collectionId: string) => void;
}

/** Saved > Collections: root collections as a grid, with an inline create action. */
export function CollectionsTab({
  collections,
  isPending,
  isError,
  onRetry,
  onOpenCollection,
}: CollectionsTabProps) {
  const { t } = useTranslation();
  const openCreate = () => useCreateCollectionStore.getState().open();

  return (
    <SavedSectionState
      isPending={isPending}
      isError={isError}
      isEmpty={false}
      emptyTitle={t("collections.tab.emptyTitle")}
      onRetry={onRetry}
      pendingContent={<CollectionsGridSkeleton />}
      errorMessage={t("collections.errors.load")}
    >
      {collections.length === 0 ? (
        <CollectionsEmptyState onCreate={openCreate} />
      ) : (
        <View className="gap-4">
          <View className="w-full flex-row justify-end">
            <LocalNotesButton
              label={t("collections.tab.create")}
              onPress={openCreate}
              variant="light"
              size="sm"
              isWidthFull={false}
              leftIcon={<Plus size={16} color="#6B7280" />}
            />
          </View>
          <CollectionsGrid
            collections={collections}
            onOpenCollection={onOpenCollection}
            showPrivacy
          />
        </View>
      )}
    </SavedSectionState>
  );
}
