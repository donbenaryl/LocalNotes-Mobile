import { memo, useMemo, type ReactNode } from "react";
import { View } from "react-native";
import { PickCard } from "@/components/PageComponents/Profile/PickCard";
import { WindowedBlock } from "@/components/ui/WindowedBlock";
import type { ListItemPublic } from "@/http/list-api/types";
import type { ViewOrigin } from "@/http/types";

const PICKS_PER_BLOCK = 6;

interface PicksBlockProps {
  picks: ListItemPublic[];
  onRefresh: () => void;
  viewOrigin?: ViewOrigin;
  /** Wrap in a WindowedBlock (Home's long feed). Off for short, bounded lists. */
  windowed: boolean;
  /** Replaces the plain PickCard, e.g. to attach extra menu items. */
  renderPick?: (pick: ListItemPublic) => ReactNode;
}

/** One chunk of the two-column picks grid. */
const PicksBlock = memo(
  function PicksBlock({ picks, onRefresh, viewOrigin, windowed, renderPick }: PicksBlockProps) {
    const renderCard = (pick: ListItemPublic) =>
      renderPick ? (
        renderPick(pick)
      ) : (
        <PickCard
          key={pick.id}
          data={pick}
          readOnly
          onRefresh={onRefresh}
          viewOrigin={viewOrigin}
        />
      );
    const leftColumn = picks.filter((_, index) => index % 2 === 0);
    const rightColumn = picks.filter((_, index) => index % 2 === 1);

    const columns = (
      <View className="flex-row gap-3">
        <View className="flex-1 gap-3">{leftColumn.map(renderCard)}</View>
        <View className="flex-1 gap-3">{rightColumn.map(renderCard)}</View>
      </View>
    );

    return windowed ? <WindowedBlock>{columns}</WindowedBlock> : columns;
  },
  (prev, next) =>
    prev.onRefresh === next.onRefresh &&
    prev.viewOrigin === next.viewOrigin &&
    prev.windowed === next.windowed &&
    prev.renderPick === next.renderPick &&
    prev.picks.length === next.picks.length &&
    prev.picks.every((pick, index) => pick === next.picks[index]),
);

interface HomePicksGridProps {
  picks: ListItemPublic[];
  onRefresh: () => void;
  viewOrigin?: ViewOrigin;
  windowed?: boolean;
  renderPick?: (pick: ListItemPublic) => ReactNode;
}

/** Two-column picks grid (alternating columns) shared by Home and collections. */
export function HomePicksGrid({
  picks,
  onRefresh,
  viewOrigin,
  windowed = true,
  renderPick,
}: HomePicksGridProps) {
  const blocks = useMemo(() => {
    const result: ListItemPublic[][] = [];
    for (let i = 0; i < picks.length; i += PICKS_PER_BLOCK) {
      result.push(picks.slice(i, i + PICKS_PER_BLOCK));
    }
    return result;
  }, [picks]);

  return (
    <View className="gap-3">
      {blocks.map((block) => (
        <PicksBlock
          key={block[0].id}
          picks={block}
          onRefresh={onRefresh}
          viewOrigin={viewOrigin}
          windowed={windowed}
          renderPick={renderPick}
        />
      ))}
    </View>
  );
}
