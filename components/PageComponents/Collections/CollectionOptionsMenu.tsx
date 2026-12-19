import { useTranslation } from "react-i18next";
import { CardOptionsMenu, type CardOptionsMenuItem } from "@/components/ui/CardOptionsMenu";
import type { CollectionDAO } from "@/http/collection-api/types";
import { useCollectionOwnerMenu } from "./useCollectionOwnerMenu";

interface CollectionOptionsMenuProps {
  collection: CollectionDAO;
  /** Levels in the collection's subtree (detail `height`); bounds where it can be nested. */
  height?: number;
  /** Called after a successful delete so a screen can leave. */
  onDeleted?: () => void;
  /** Omit Share from the owner menu (the detail header has its own share button). */
  hideShare?: boolean;
  /** Actions for collections you don't own (e.g. Move / Remove from the collection holding it). */
  extraMenuItems?: CardOptionsMenuItem[];
}

function OwnerOptionsMenu({
  collection,
  height,
  onDeleted,
  hideShare,
}: Omit<CollectionOptionsMenuProps, "extraMenuItems">) {
  const { t } = useTranslation();
  const { items, modals } = useCollectionOwnerMenu(collection, { height, onDeleted, hideShare });
  return (
    <>
      <CardOptionsMenu items={items} accessibilityLabel={t("collections.menu.open")} />
      {modals}
    </>
  );
}

/**
 * The three-dot menu for a collection, shared by the grid card and the detail header.
 * Owner: Edit, Privacy, Share, Move, Delete. Not owner: only `extraMenuItems`; renders
 * nothing when there are none.
 */
export function CollectionOptionsMenu({
  collection,
  height,
  onDeleted,
  hideShare,
  extraMenuItems,
}: CollectionOptionsMenuProps) {
  const { t } = useTranslation();
  if (collection.is_owner) {
    return (
      <OwnerOptionsMenu
        collection={collection}
        height={height}
        onDeleted={onDeleted}
        hideShare={hideShare}
      />
    );
  }
  if (!extraMenuItems?.length) return null;
  return <CardOptionsMenu items={extraMenuItems} accessibilityLabel={t("collections.menu.open")} />;
}
