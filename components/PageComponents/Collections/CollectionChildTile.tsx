import { useRouter } from "expo-router";
import type { CollectionDAO } from "@/http/collection-api/types";
import { buildCollectionHref, type CollectionOrigin } from "@/utils/collectionMenu";
import { CollectionCard } from "./CollectionCard";

interface CollectionChildTileProps {
  collection: CollectionDAO;
  origin?: CollectionOrigin;
  onOpenCollection?: (collectionId: string) => void;
}

/** A sub-collection tile; tapping opens it in place or pushes the detail route. */
export function CollectionChildTile({
  collection,
  origin,
  onOpenCollection,
}: CollectionChildTileProps) {
  const router = useRouter();
  return (
    <CollectionCard
      collection={collection}
      onPress={() =>
        onOpenCollection
          ? onOpenCollection(collection.id)
          : router.push(buildCollectionHref(collection.id, origin))
      }
    />
  );
}
