import { useTranslation } from "react-i18next";
import { Share2 } from "lucide-react-native";
import { CardOptionsMenu } from "@/components/ui/CardOptionsMenu";
import { useShareCollection } from "@/hooks/useShareCollection";
import type { CollectionDAO } from "@/http/collection-api/types";

interface CollectionViewerMenuProps {
  collection: CollectionDAO;
}

/** Read-only menu for someone else's public collection: Share only. */
export function CollectionViewerMenu({ collection }: CollectionViewerMenuProps) {
  const { t } = useTranslation();
  const share = useShareCollection(collection);
  return (
    <CardOptionsMenu
      accessibilityLabel={t("collections.menu.open")}
      items={[
        {
          kind: "action",
          key: "share",
          label: t("collections.menu.share"),
          icon: Share2,
          onPress: share,
        },
      ]}
    />
  );
}
