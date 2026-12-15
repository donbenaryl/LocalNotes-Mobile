import { memo, useMemo, type ReactNode } from "react";
import { View } from "react-native";
import { WindowedBlock } from "@/components/ui/WindowedBlock";
import { chunk, getInitialBlockState } from "@/utils/feedWindow";

const DEFAULT_ESTIMATED_ITEM_HEIGHT = 360;

interface WindowedListProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** Items per windowed block. */
  blockSize?: number;
  /** Rough height of one item, used as the spacer for blocks that start unmounted. */
  estimatedItemHeight?: number;
  /** NativeWind classes for the gap between items inside a block and between blocks. */
  gapClassName?: string;
}

interface ListBlockProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  gapClassName: string;
  initialNear: boolean;
  estimatedHeight: number;
}

function ListBlockInner<T>({
  items,
  getKey,
  renderItem,
  gapClassName,
  initialNear,
  estimatedHeight,
}: ListBlockProps<T>) {
  return (
    <WindowedBlock initialNear={initialNear} estimatedHeight={estimatedHeight}>
      <View className={gapClassName}>
        {items.map((item) => (
          <View key={getKey(item)}>{renderItem(item)}</View>
        ))}
      </View>
    </WindowedBlock>
  );
}

const ListBlock = memo(
  ListBlockInner,
  (prev, next) =>
    prev.renderItem === next.renderItem &&
    prev.getKey === next.getKey &&
    prev.gapClassName === next.gapClassName &&
    prev.initialNear === next.initialNear &&
    prev.estimatedHeight === next.estimatedHeight &&
    prev.items.length === next.items.length &&
    prev.items.every((item, index) => item === next.items[index]),
) as typeof ListBlockInner;

/**
 * A vertical list of cards split into `WindowedBlock` chunks, for long
 * non-virtualized feeds inside a scroll view. Pass stable `getKey` /
 * `renderItem` references (module-level or `useCallback`) so blocks can memoize.
 */
export function WindowedList<T>({
  items,
  getKey,
  renderItem,
  blockSize = 2,
  estimatedItemHeight = DEFAULT_ESTIMATED_ITEM_HEIGHT,
  gapClassName = "gap-4",
}: WindowedListProps<T>) {
  const blocks = useMemo(() => chunk(items, blockSize), [items, blockSize]);

  return (
    <View className={gapClassName}>
      {blocks.map((block, index) => (
        <ListBlock
          key={getKey(block[0])}
          items={block}
          getKey={getKey}
          renderItem={renderItem}
          gapClassName={gapClassName}
          {...getInitialBlockState(index, block.length, estimatedItemHeight)}
        />
      ))}
    </View>
  );
}
