import { useMemo } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { CollectionCard } from "./CollectionCard";
import type { CollectionDAO } from "@/http/collection-api/types";
import { buildCollectionHref, type CollectionOrigin } from "@/utils/collectionMenu";

interface CollectionsGridProps {
  collections: CollectionDAO[];
  /** Where the grid lives; forwarded so the detail screen can adapt its chrome. */
  origin?: CollectionOrigin;
  /** Open in place (e.g. inside Saved) instead of pushing the detail route. */
  onOpenCollection?: (collectionId: string) => void;
}

/** Two-column grid of collection tiles; tapping opens the detail screen. */
export function CollectionsGrid({ collections, origin, onOpenCollection }: CollectionsGridProps) {
  const router = useRouter();
  const rows = useMemo(() => {
    const out: CollectionDAO[][] = [];
    for (let i = 0; i < collections.length; i += 2) out.push(collections.slice(i, i + 2));
    return out;
  }, [collections]);

  return (
    <View className="gap-4">
      {rows.map((row) => (
        <View key={row[0].id} className="flex-row gap-3">
          {row.map((collection) => (
            <CollectionCard
              key={collection.id}
              collection={collection}
              onPress={() =>
                onOpenCollection
                  ? onOpenCollection(collection.id)
                  : router.push(buildCollectionHref(collection.id, origin))
              }
            />
          ))}
          {row.length === 1 ? <View className="flex-1" /> : null}
        </View>
      ))}
    </View>
  );
}
