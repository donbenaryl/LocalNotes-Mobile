import { useMemo } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { CollectionCard } from "./CollectionCard";
import type { CollectionDAO } from "@/http/collection-api/types";

interface CollectionsGridProps {
  collections: CollectionDAO[];
}

/** Two-column grid of collection tiles; tapping opens the detail screen. */
export function CollectionsGrid({ collections }: CollectionsGridProps) {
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
                router.push({
                  pathname: "/collections/[collectionId]",
                  params: { collectionId: collection.id },
                })
              }
            />
          ))}
          {row.length === 1 ? <View className="flex-1" /> : null}
        </View>
      ))}
    </View>
  );
}
