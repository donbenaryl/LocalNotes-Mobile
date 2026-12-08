import { memo, useMemo, type ReactNode } from "react";
import { View } from "react-native";
import { WindowedBlock } from "@/components/ui/WindowedBlock";
import { chunk } from "@/utils/feedWindow";

interface WindowedListProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** Items per windowed block. */
  blockSize?: number;
  /** NativeWind classes for the gap between items inside a block and between blocks. */
  gapClassName?: string;
}

interface ListBlockProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  gapClassName: string;
}

function ListBlockInner<T>({
  items,
  getKey,
  renderItem,
  gapClassName,
}: ListBlockProps<T>) {
  return (
    <WindowedBlock>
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
  blockSize = 4,
  gapClassName = "gap-4",
}: WindowedListProps<T>) {
  const blocks = useMemo(() => chunk(items, blockSize), [items, blockSize]);

  return (
    <View className={gapClassName}>
      {blocks.map((block) => (
        <ListBlock
          key={getKey(block[0])}
          items={block}
          getKey={getKey}
          renderItem={renderItem}
          gapClassName={gapClassName}
        />
      ))}
    </View>
  );
}
