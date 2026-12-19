import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { SpinLoader } from "@/components/ui/SpinLoader";
import { CollectionsGrid } from "@/components/PageComponents/Collections/CollectionsGrid";
import type { CollectionDAO } from "@/http/collection-api/types";

interface HomeCollectionsSectionProps {
  collections: CollectionDAO[];
  isFetchingNextPage: boolean;
}

/** Discovery > Collection: collections visible to the viewer (privacy enforced by the backend), including their own. */
export function HomeCollectionsSection({
  collections,
  isFetchingNextPage,
}: HomeCollectionsSectionProps) {
  const { t } = useTranslation();

  if (collections.length === 0) {
    return (
      <EmptyScreen
        title={t("home.emptyCollections")}
        description={t("home.emptyCollectionsDescription")}
        className="justify-center py-20"
      />
    );
  }

  return (
    <View className="mb-6">
      <CollectionsGrid collections={collections} windowed />
      {isFetchingNextPage ? <SpinLoader className="py-6" /> : null}
    </View>
  );
}
