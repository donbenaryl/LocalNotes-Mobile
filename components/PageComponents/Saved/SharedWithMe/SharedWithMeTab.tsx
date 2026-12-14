import { useCallback, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { useRegisterSectionPullToRefresh } from "@/components/ui/SectionPullToRefreshContext";
import { useSharedByMe } from "@/hooks/useSharedByMe";
import { useSharedWithMe } from "@/hooks/useSharedWithMe";
import { SharedSubToggle, type SharedSubTab } from "./SharedSubToggle";
import { SharedWithMeSection } from "./SharedWithMeSection";
import { SharedWithOthersSection } from "./SharedWithOthersSection";

export function SharedWithMeTab() {
  const { t } = useTranslation();
  const [subTab, setSubTab] = useState<SharedSubTab>("with-me");

  const {
    shared: sharedWithMe,
    totalCount: sharedWithMeCount,
    isPending: withMePending,
    isError: withMeError,
    isRefetching: withMeRefetching,
    refetch: refetchWithMe,
  } = useSharedWithMe();

  const {
    shared: sharedByMe,
    totalCount: sharedByMeCount,
    isPending: othersPending,
    isError: othersError,
    isRefetching: othersRefetching,
    refetch: refetchOthers,
  } = useSharedByMe(subTab === "with-others");

  const isRefetching =
    subTab === "with-me" ? withMeRefetching : othersRefetching;
  const handleRefresh = useCallback(() => {
    if (subTab === "with-me") {
      void refetchWithMe();
    } else {
      void refetchOthers();
    }
  }, [subTab, refetchWithMe, refetchOthers]);

  useRegisterSectionPullToRefresh(
    "shared-with-me",
    handleRefresh,
    isRefetching,
  );

  return (
    <View className="px-4">
      <SharedSubToggle
        activeTab={subTab}
        onChange={setSubTab}
        withMeLabel={t("saved.sharedWithMe.toggleWithMe")}
        withOthersLabel={t("saved.sharedWithMe.toggleWithOthers")}
      />

      {subTab === "with-others" ? (
        <SharedWithOthersSection
          shared={sharedByMe}
          totalCount={sharedByMeCount}
          isPending={othersPending}
          isError={othersError}
          onRetry={() => void refetchOthers()}
        />
      ) : (
        <SharedWithMeSection
          shared={sharedWithMe}
          totalCount={sharedWithMeCount}
          isPending={withMePending}
          isError={withMeError}
          onRetry={() => void refetchWithMe()}
        />
      )}
    </View>
  );
}
