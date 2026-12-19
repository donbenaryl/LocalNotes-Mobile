import { memo, useCallback, useMemo } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { CollectionCard } from "./CollectionCard";
import { WindowedBlock } from "@/components/ui/WindowedBlock";
import type { CollectionDAO } from "@/http/collection-api/types";
import { buildCollectionHref, type CollectionOrigin } from "@/utils/collectionMenu";
import { chunk, splitColumns } from "@/utils/masonry";

const COLLECTIONS_PER_BLOCK = 3;

interface CollectionsBlockProps {
  collections: CollectionDAO[];
  windowed: boolean;
  showPrivacy: boolean;
  onOpen: (collectionId: string) => void;
}

/** One vertical chunk of a single masonry column. */
const CollectionsBlock = memo(function CollectionsBlock({
  collections,
  windowed,
  showPrivacy,
  onOpen,
}: CollectionsBlockProps) {
  // onOpen is stable (see CollectionsGrid), so this block only re-renders when its data changes.
  const cards = (
    <View className="gap-3">
      {collections.map((collection) => (
        // flex-row gives CollectionCard's flex:1 pressable a width to fill without collapsing its height.
        <View key={collection.id} className="flex-row">
          <CollectionCard
            collection={collection}
            showPrivacy={showPrivacy}
            onPress={() => onOpen(collection.id)}
          />
        </View>
      ))}
    </View>
  );

  return windowed ? <WindowedBlock>{cards}</WindowedBlock> : cards;
});

interface CollectionsColumnProps {
  collections: CollectionDAO[];
  windowed: boolean;
  showPrivacy: boolean;
  onOpen: (collectionId: string) => void;
}

/** A masonry column; windowed per chunk so the two columns never wait on each other. */
function CollectionsColumn({ collections, windowed, showPrivacy, onOpen }: CollectionsColumnProps) {
  const blocks = useMemo(() => chunk(collections, COLLECTIONS_PER_BLOCK), [collections]);
  return (
    <View className="min-w-0 flex-1 gap-3">
      {blocks.map((block) => (
        <CollectionsBlock
          key={block[0].id}
          collections={block}
          windowed={windowed}
          showPrivacy={showPrivacy}
          onOpen={onOpen}
        />
      ))}
    </View>
  );
}

interface CollectionsGridProps {
  collections: CollectionDAO[];
  /** Where the grid lives; forwarded so the detail screen can adapt its chrome. */
  origin?: CollectionOrigin;
  /** Open in place (e.g. inside Saved) instead of pushing the detail route. */
  onOpenCollection?: (collectionId: string) => void;
  /** Unmount offscreen blocks (long, paginated feeds such as Discovery). */
  windowed?: boolean;
  /** Show each card's privacy label (Saved > Collections only). */
  showPrivacy?: boolean;
}

/** Two-column masonry grid of collection tiles; tapping opens the detail screen. */
export function CollectionsGrid({
  collections,
  origin,
  onOpenCollection,
  windowed = false,
  showPrivacy = false,
}: CollectionsGridProps) {
  const router = useRouter();
  // Split once for the whole list (not per block) so a short column never leaves a gap.
  const [left, right] = useMemo(() => splitColumns(collections), [collections]);

  const onOpen = useCallback(
    (collectionId: string) =>
      onOpenCollection
        ? onOpenCollection(collectionId)
        : router.push(buildCollectionHref(collectionId, origin)),
    [onOpenCollection, router, origin],
  );

  return (
    <View className="flex-row gap-3">
      <CollectionsColumn collections={left} windowed={windowed} showPrivacy={showPrivacy} onOpen={onOpen} />
      <CollectionsColumn collections={right} windowed={windowed} showPrivacy={showPrivacy} onOpen={onOpen} />
    </View>
  );
}
