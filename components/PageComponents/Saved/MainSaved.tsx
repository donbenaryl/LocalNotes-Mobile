import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, type Href } from "expo-router";
import { Inbox, Bookmark, Users } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { type TabItem } from "@/components/ui/Tabs";
import { type SectionPagerPage } from "@/components/ui/SectionPager";
import { SwipeBackView } from "@/components/ui/SwipeBackView";
import { SectionTabsScrollLayout } from "@/components/ui/SectionTabsScrollLayout";
import {
  SectionPullToRefreshProvider,
} from "@/components/ui/SectionPullToRefreshContext";
import { SavedCollectionStickyHeader } from "@/components/PageComponents/Collections/SavedCollectionStickyHeader";
import { DraftsTab } from "@/components/PageComponents/Saved/Drafts/DraftsTab";
import { SavedTabContent } from "@/components/PageComponents/Saved/Saved/SavedTabContent";
import { SharedWithMeTab } from "@/components/PageComponents/Saved/SharedWithMe/SharedWithMeTab";
import { useSavedCollectionViewStore } from "@/stores/useSavedCollectionViewStore";
import { useSectionRouteStore } from "@/stores/useSectionRouteStore";
import { resolveSectionTabFromPathname } from "@/utils/sectionTabSync";

interface SavedTabItem extends TabItem {
  href: Href;
}

function getActiveTab(pathname: string): string {
  const segment = pathname.split("/").filter(Boolean).pop();
  if (segment === "shared-with-me") return "shared-with-me";
  if (segment === "saved") return "saved";
  return "draft";
}

export default function MainSaved() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const [activeTab, setActiveTab] = useState(() => getActiveTab(pathname));

  useEffect(() => {
    const lastHref = useSectionRouteStore.getState().lastHrefBySection.saved;
    setActiveTab((current) => {
      const tab = resolveSectionTabFromPathname({
        pathname,
        sectionSegment: "/saved",
        defaultTabId: "draft",
        getActiveTabFromPathname: getActiveTab,
        lastHref,
        currentActiveTab: current,
      });
      return tab ?? current;
    });
  }, [pathname]);

  const openCollectionId = useSavedCollectionViewStore((s) => s.collectionId);
  const collectionOpen = openCollectionId !== null;
  const resetToken = useSectionRouteStore(
    (s) => s.sectionResetTokens.saved ?? 0,
  );
  const didMountRef = useRef(false);
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    setActiveTab("draft");
    useSavedCollectionViewStore.getState().close();
  }, [resetToken]);

  const tabs: SavedTabItem[] = useMemo(
    () => [
      {
        id: "draft",
        label: t("saved.tabs.drafts"),
        icon: Inbox,
        href: "/(app)/(tabs)/saved/draft",
      },
      {
        id: "saved",
        label: t("saved.tabs.saved"),
        icon: Bookmark,
        href: "/(app)/(tabs)/saved/saved",
      },
      {
        id: "shared-with-me",
        label: t("saved.tabs.sharedWithMe"),
        icon: Users,
        href: "/(app)/(tabs)/saved/shared-with-me",
      },
    ],
    [t],
  );

  const closeCollection = useCallback(() => {
    useSavedCollectionViewStore.getState().close();
  }, []);

  const handleTabChange = useCallback((tabId: string) => {
    setActiveTab(tabId);
  }, []);

  const pages: SectionPagerPage[] = useMemo(
    () => [
      { id: "draft", href: tabs[0].href, render: () => <DraftsTab /> },
      { id: "saved", href: tabs[1].href, render: () => <SavedTabContent /> },
      {
        id: "shared-with-me",
        href: tabs[2].href,
        render: () => <SharedWithMeTab />,
      },
    ],
    [tabs],
  );

  return (
    <SectionPullToRefreshProvider activeTabId={activeTab}>
      <SwipeBackView enabled={collectionOpen} onBack={closeCollection}>
        <SectionTabsScrollLayout
          sectionId="saved"
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          pages={pages}
          hideHeader={collectionOpen}
          hideTabs={collectionOpen}
          stickyHeader={
            openCollectionId ? (
              <SavedCollectionStickyHeader collectionId={openCollectionId} />
            ) : undefined
          }
        />
      </SwipeBackView>
    </SectionPullToRefreshProvider>
  );
}
