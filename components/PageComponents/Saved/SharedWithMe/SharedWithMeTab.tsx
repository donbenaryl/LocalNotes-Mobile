import { useCallback, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Users } from "lucide-react-native";
import { useRegisterSectionPullToRefresh } from "@/components/ui/SectionPullToRefreshContext";
import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { useProfile } from "@/hooks/useProfileList";
import { useSharedByMe } from "@/hooks/useSharedByMe";
import { SavedSectionState } from "@/components/PageComponents/Saved/SavedSectionState";
import { SharedSubToggle, type SharedSubTab } from "./SharedSubToggle";
import { SharedWithOthersSection } from "./SharedWithOthersSection";

export function SharedWithMeTab() {
  const { t } = useTranslation();
  const [subTab, setSubTab] = useState<SharedSubTab>("with-me");
  // All lists start collapsed; expanding one collapses the others.
  const [expandedListId, setExpandedListId] = useState<string | null>(null);

  const {
    list: collaborativeLists,
    isPending: collabPending,
    isError: collabError,
    isRefetching: collabRefetching,
    refetch: refetchCollab,
  } = useProfile({ category: "collaborative", dto: { status: "" } });

  const {
    list: sharedLists,
    isPending: sharedPending,
    isError: sharedError,
    isRefetching: sharedRefetching,
    refetch: refetchShared,
  } = useProfile({ category: "shared-with-me", dto: { status: "" } });

  const {
    shared: sharedByMe,
    totalCount: sharedByMeCount,
    isPending: othersPending,
    isError: othersError,
    isRefetching: othersRefetching,
    refetch: refetchOthers,
  } = useSharedByMe(subTab === "with-others");

  const isFullyEmpty =
    !collabPending &&
    !sharedPending &&
    !collabError &&
    !sharedError &&
    collaborativeLists.length === 0 &&
    sharedLists.length === 0;

  const isRefetching =
    subTab === "with-me" ? sharedRefetching || collabRefetching : othersRefetching;
  const handleRefresh = useCallback(() => {
    if (subTab === "with-me") {
      void Promise.all([refetchShared(), refetchCollab()]);
    } else {
      void refetchOthers();
    }
  }, [subTab, refetchShared, refetchCollab, refetchOthers]);

  useRegisterSectionPullToRefresh("shared-with-me", handleRefresh, isRefetching);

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
      ) : isFullyEmpty ? (
        <EmptyScreen
          icon={<Users size={40} color="#D1D5DB" />}
          title={t("saved.sharedWithMe.emptyTitle")}
          description={t("saved.sharedWithMe.emptyDescription")}
          className="py-16"
        />
      ) : (
        <SavedSectionState
          isPending={sharedPending}
          isError={sharedError}
          isEmpty={sharedLists.length === 0}
          onRetry={() => void refetchShared()}
          emptyTitle={t("saved.sharedWithMe.emptyTitle")}
        >
          <View className="gap-4">
            {sharedLists.map((item) => (
              <ListCardDetailed
                key={item.id}
                list={item}
                collapsible
                expanded={expandedListId === item.id}
                onExpand={() => setExpandedListId(item.id)}
                onCollapse={() => setExpandedListId(null)}
              />
            ))}
          </View>
        </SavedSectionState>
      )}
    </View>
  );
}
