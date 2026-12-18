export type MarkerSwapStep = "idle" | "clear" | "apply";

/** Same ids in the same order → same key, so pure data refreshes never swap pins. */
export function getMarkerSetKey(markers: readonly { id: string }[]): string {
  return markers.map((marker) => marker.id).join("|");
}

/**
 * Next step when the pin set on a long-lived native map changes.
 *
 * react-native-maps on iOS throws an uncatchable NSException when a live map's
 * pins are removed and inserted in the same commit. Swapping sets in two
 * commits (remove everything, then insert into the empty map) avoids it
 * without remounting the MapView.
 *
 * `stagedKey` is null while the map has been deliberately cleared.
 */
export function planMarkerSwap(input: {
  stagedKey: string | null;
  stagedCount: number;
  currentKey: string;
}): MarkerSwapStep {
  if (input.stagedKey === input.currentKey) return "idle";
  if (input.stagedCount > 0) return "clear";
  return "apply";
}
