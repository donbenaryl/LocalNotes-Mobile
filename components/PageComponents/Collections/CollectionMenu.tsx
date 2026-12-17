import type { CollectionDAO } from "@/http/collection-api/types";
import { CollectionOptionsMenu } from "./CollectionOptionsMenu";

interface CollectionMenuProps {
  collection: CollectionDAO;
  /** Levels in this collection's subtree (detail `height`); bounds where it can be nested. */
  height?: number;
  /** Called after a successful delete so the screen can leave. */
  onDeleted: () => void;
}

/** Owner menu for a collection on the detail header: Rename, Privacy, Share, Move, Delete. */
export function CollectionMenu({ collection, height, onDeleted }: CollectionMenuProps) {
  return <CollectionOptionsMenu collection={collection} height={height} onDeleted={onDeleted} />;
}
