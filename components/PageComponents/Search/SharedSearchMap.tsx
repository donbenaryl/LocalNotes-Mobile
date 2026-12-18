import { memo, useMemo } from "react";
import { SearchMap } from "@/components/PageComponents/Search/SearchMap";
import { usePicksSearch } from "@/hooks/usePicksSearch";
import { useListSearch } from "@/hooks/useListSearch";
import { useCollectionSearch } from "@/hooks/useCollectionSearch";
import { usePeopleSearch } from "@/hooks/usePeopleSearch";
import { useSearchAreaLabel } from "@/hooks/useSearchAreaLabel";
import { selectSearchMapInputs } from "@/utils/searchMapData";

interface SharedSearchMapProps {
  activeTab: string;
  mapWidth: number;
  mapHeight?: number;
  onUserInteraction: () => void;
}

/**
 * The one map for every Search tab. Owns the four search subscriptions so
 * result updates re-render only the map, not the chrome or the tab pages.
 * Subscribing to all four also keeps the tab badge counts current (they share
 * query keys with the tab hooks, so there are no extra requests).
 */
export const SharedSearchMap = memo(function SharedSearchMap({
  activeTab,
  mapWidth,
  mapHeight,
  onUserInteraction,
}: SharedSearchMapProps) {
  const { picks } = usePicksSearch();
  const { lists } = useListSearch();
  const { people } = usePeopleSearch();
  useCollectionSearch();
  const areaLabel = useSearchAreaLabel();

  const inputs = useMemo(
    () => selectSearchMapInputs(activeTab, { picks, lists, people }),
    [activeTab, picks, lists, people],
  );

  return (
    <SearchMap
      mode={inputs.mode}
      lists={inputs.lists}
      picks={inputs.picks}
      people={inputs.people}
      areaLabel={areaLabel}
      heightRatio={1}
      mapWidth={mapWidth}
      mapHeight={mapHeight}
      bottomOverlayHeight={0}
      onUserInteraction={onUserInteraction}
    />
  );
});
