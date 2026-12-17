import { useCallback } from "react";
import { View } from "react-native";
import { FolderOpen } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { SpinLoader } from "@/components/ui/SpinLoader";
import { CollectionsGrid } from "@/components/PageComponents/Collections/CollectionsGrid";
import { CollectionsGridSkeleton } from "@/components/PageComponents/Collections/CollectionsGridSkeleton";
import { useProfileCollections } from "@/hooks/useProfileCollections";
import { useRegisterProfilePullToRefresh } from "./ProfilePullToRefreshContext";

interface ProfileCollectionsTabProps {
  userId: string;
}

/**
 * Profile > Collections. The backend already filters by each collection's own privacy (owner sees
 * all, viewers only what they may open), so the client just renders what it receives.
 */
export function ProfileCollectionsTab({ userId }: ProfileCollectionsTabProps) {
  const { t } = useTranslation();
  const {
    collections,
    isPending,
    isError,
    isRefetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useProfileCollections(userId);

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  useRegisterProfilePullToRefresh("collections", handleRefresh, isRefetching);

  if (isPending) {
    return (
      <View className="px-4">
        <CollectionsGridSkeleton />
      </View>
    );
  }

  if (isError) {
    return (
      <View className="items-center gap-3 px-4 py-12">
        <EmptyScreen title={t("collections.errors.load")} />
        <LocalNotesButton
          label={t("collections.detail.retry")}
          onPress={handleRefresh}
          variant="dark"
          size="sm"
          isWidthFull={false}
        />
      </View>
    );
  }

  if (collections.length === 0) {
    return (
      <EmptyScreen
        className="py-16"
        icon={<FolderOpen size={48} color="#D1D5DB" />}
        title={t("collections.profile.emptyTitle")}
        description={t("collections.profile.emptyDescription")}
      />
    );
  }

  return (
    <View className="gap-4 px-4">
      <CollectionsGrid collections={collections} origin="profile" />
      {isFetchingNextPage ? <SpinLoader className="py-4" /> : null}
      {hasNextPage && !isFetchingNextPage ? (
        <LocalNotesButton
          label={t("collections.profile.loadMore")}
          onPress={() => void fetchNextPage()}
          variant="light"
          size="sm"
          isWidthFull={false}
        />
      ) : null}
    </View>
  );
}
