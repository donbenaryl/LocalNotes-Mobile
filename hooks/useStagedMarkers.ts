import { useEffect, useMemo, useState } from "react";
import type { SearchMapMarker } from "@/utils/searchMapMarkers";
import { getMarkerSetKey, planMarkerSwap } from "@/utils/searchMapMarkerSwap";

interface StagedPins {
  key: string | null;
  markers: SearchMapMarker[];
}

const NO_MARKERS: SearchMapMarker[] = [];

/**
 * Pins to hand to the long-lived shared MapView. When the pin set changes it
 * first renders no pins, then the new set on the next frame, so a live iOS map
 * never removes and inserts pins in one commit (see planMarkerSwap). While the
 * set is unchanged it returns `markers` directly, so data refreshes update pins
 * in place with no extra render.
 */
export function useStagedMarkers(
  markers: SearchMapMarker[],
): SearchMapMarker[] {
  const currentKey = useMemo(() => getMarkerSetKey(markers), [markers]);
  const [staged, setStaged] = useState<StagedPins>(() => ({
    key: currentKey,
    markers,
  }));

  const step = planMarkerSwap({
    stagedKey: staged.key,
    stagedCount: staged.markers.length,
    currentKey,
  });

  // Each step lands on its own frame so the clear and the insert are separate
  // native commits.
  useEffect(() => {
    if (step === "idle") return;
    const frame = requestAnimationFrame(() =>
      setStaged(
        step === "clear"
          ? { key: null, markers: NO_MARKERS }
          : { key: currentKey, markers },
      ),
    );
    return () => cancelAnimationFrame(frame);
  }, [step, currentKey, markers]);

  return step === "idle" ? markers : staged.markers;
}
