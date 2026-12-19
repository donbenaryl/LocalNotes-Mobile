import { CollectionMenu } from "./CollectionMenu";
import type { CollectionDetailDAO } from "@/http/collection-api/types";

interface CollectionHeaderMenuProps {
  collection: CollectionDetailDAO;
  onDeleted: () => void;
}

/** Owner menu (Share lives in the header's send button); nothing for other people's collections. */
export function CollectionHeaderMenu({ collection, onDeleted }: CollectionHeaderMenuProps) {
  if (!collection.is_owner) return null;
  return (
    <CollectionMenu
      collection={collection}
      height={collection.height}
      onDeleted={onDeleted}
      hideShare
    />
  );
}
