import { memo, useCallback, useMemo } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { CollectionCard } from "./CollectionCard";
import { WindowedBlock } from "@/components/ui/WindowedBlock";
import type { CollectionDAO } from "@/http/collection-api/types";
import { buildCollectionHref, type CollectionOrigin } from "@/utils/collectionMenu";
import { splitColumns } from "@/utils/masonry";

const COLLECTIONS_PER_BLOCK = 6;

interface CollectionsBlockProps {
  collections: CollectionDAO[];
  windowed: boolean;
  onOpen: (collectionId: string) => void;
}

/** One chunk of the two-column masonry grid. */
const CollectionsBlock = memo(function CollectionsBlock({
  collections,
  windowed,
  onOpen,
}: CollectionsBlockProps) {
  const [left, right] = splitColumns(collections);
  const renderCard = (collection: CollectionDAO) => (
    // flex-row gives CollectionCard's flex:1 pressable a width to fill without collapsing its height.
    <View key={collection.id} className="flex-row">
      <CollectionCard collection={collection} onPress={() => onOpen(collection.id)} />
    </View>
  );
  // onOpen is stable (see CollectionsGrid), so this block only re-renders when its data changes.

  const columns = (
    <View className="flex-row gap-3">
      <View className="min-w-0 flex-1 gap-3">{left.map(renderCard)}</View>
      <View className="min-w-0 flex-1 gap-3">{right.map(renderCard)}</View>
    </View>
  );

  return windowed ? <WindowedBlock>{columns}</WindowedBlock> : columns;
});

interface CollectionsGridProps {
  collections: CollectionDAO[];
  /** Where the grid lives; forwarded so the detail screen can adapt its chrome. */
  origin?: CollectionOrigin;
  /** Open in place (e.g. inside Saved) instead of pushing the detail route. */
  onOpenCollection?: (collectionId: string) => void;
  /** Unmount offscreen blocks (long, paginated feeds such as Discovery). */
  windowed?: boolean;
}

/** Two-column masonry grid of collection tiles; tapping opens the detail screen. */
export function CollectionsGrid({
  collections,
  origin,
  onOpenCollection,
  windowed = false,
}: CollectionsGridProps) {
  const router = useRouter();
  const blocks = useMemo(() => {
    const out: CollectionDAO[][] = [];
    for (let i = 0; i < collections.length; i += COLLECTIONS_PER_BLOCK) {
      out.push(collections.slice(i, i + COLLECTIONS_PER_BLOCK));
    }
    return out;
  }, [collections]);

  const onOpen = useCallback(
    (collectionId: string) =>
      onOpenCollection
        ? onOpenCollection(collectionId)
        : router.push(buildCollectionHref(collectionId, origin)),
    [onOpenCollection, router, origin],
  );

  return (
    <View className="gap-3">
      {blocks.map((block) => (
        <CollectionsBlock key={block[0].id} collections={block} windowed={windowed} onOpen={onOpen} />
      ))}
    </View>
  );
}
