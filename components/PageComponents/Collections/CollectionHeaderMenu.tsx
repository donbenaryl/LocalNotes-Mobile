import { CollectionMenu } from "./CollectionMenu";
import { CollectionViewerMenu } from "./CollectionViewerMenu";
import { canShareCollection } from "@/utils/collectionMenu";
import type { CollectionDetailDAO } from "@/http/collection-api/types";

interface CollectionHeaderMenuProps {
  collection: CollectionDetailDAO;
  onDeleted: () => void;
}

/** Owner menu, or the viewer share menu for public collections; nothing otherwise. */
export function CollectionHeaderMenu({ collection, onDeleted }: CollectionHeaderMenuProps) {
  if (collection.is_owner) {
    return (
      <CollectionMenu collection={collection} height={collection.height} onDeleted={onDeleted} />
    );
  }
  return canShareCollection(collection) ? <CollectionViewerMenu collection={collection} /> : null;
}
