import type { CollectionDAO } from "@/http/collection-api/types";
import { CollectionOptionsMenu } from "./CollectionOptionsMenu";

interface CollectionMenuProps {
  collection: CollectionDAO;
  /** Levels in this collection's subtree (detail `height`); bounds where it can be nested. */
  height?: number;
  /** Called after a successful delete so the screen can leave. */
  onDeleted: () => void;
  /** Omit Share from the menu. */
  hideShare?: boolean;
}

/** Owner menu for a collection on the detail header: Edit, Privacy, Share (unless hidden), Move, Delete. */
export function CollectionMenu({ collection, height, onDeleted, hideShare }: CollectionMenuProps) {
  return (
    <CollectionOptionsMenu
      collection={collection}
      height={height}
      onDeleted={onDeleted}
      hideShare={hideShare}
    />
  );
}
