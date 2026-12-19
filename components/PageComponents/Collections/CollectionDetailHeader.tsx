import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Plus, Send } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { PageHeader } from "@/components/ui/PageHeader";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { useOpenCollectionShare } from "@/hooks/useOpenCollectionShare";
import type { CollectionDetailDAO } from "@/http/collection-api/types";
import { canShareCollection } from "@/utils/collectionMenu";
import { AddToCollectionSheet } from "./AddToCollectionSheet";
import { CollectionHeaderMenu } from "./CollectionHeaderMenu";

interface CollectionDetailHeaderProps {
  collection?: CollectionDetailDAO;
  onBack: () => void;
  onDeleted: () => void;
  /** When false, skip safe-area top padding (inside the tabs shell). */
  includeSafeArea?: boolean;
  /** Optional header content, e.g. the breadcrumb. */
  children?: ReactNode;
}

const ICON_BUTTON_CLASS =
  "h-8 w-8 items-center justify-center rounded-full bg-gray-100 dark:bg-dk-card cursor-pointer active:opacity-70";

function HeaderActions({
  collection,
  onDeleted,
}: {
  collection: CollectionDetailDAO;
  onDeleted: () => void;
}) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const share = useOpenCollectionShare(collection);
  const [addOpen, setAddOpen] = useState(false);

  return (
    <View className="flex-row items-center gap-2">
      {collection.is_owner ? (
        <Pressable
          onPress={() => setAddOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t("collections.header.add")}
          hitSlop={8}
          className={ICON_BUTTON_CLASS}
        >
          <Plus size={18} color={iconColor} />
        </Pressable>
      ) : null}
      {canShareCollection(collection) ? (
        <Pressable
          onPress={share}
          accessibilityRole="button"
          accessibilityLabel={t("collections.menu.share")}
          hitSlop={8}
          className={ICON_BUTTON_CLASS}
        >
          <Send size={16} color={iconColor} />
        </Pressable>
      ) : null}
      <CollectionHeaderMenu collection={collection} onDeleted={onDeleted} />
      {collection.is_owner ? (
        <AddToCollectionSheet
          visible={addOpen}
          collection={collection}
          onClose={() => setAddOpen(false)}
        />
      ) : null}
    </View>
  );
}

/** Shared header for collection detail (Saved tab and stand-alone route): back, + , send, menu. */
export function CollectionDetailHeader({
  collection,
  onBack,
  onDeleted,
  includeSafeArea = true,
  children,
}: CollectionDetailHeaderProps) {
  return (
    <PageHeader
      onBack={onBack}
      includeSafeArea={includeSafeArea}
      rightChild={
        collection ? <HeaderActions collection={collection} onDeleted={onDeleted} /> : undefined
      }
    >
      {children}
    </PageHeader>
  );
}
