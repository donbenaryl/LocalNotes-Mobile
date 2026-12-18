import { useSearchStore } from "@/stores/useSearchStore";
import { useHomeLocationLabel } from "@/hooks/useHomeLocationLabel";
import { formatCity } from "@/utils/location";

/** City label for the active search area, or undefined when searching all locations. */
export function useSearchAreaLabel(): string | undefined {
  const locationMode = useSearchStore((s) => s.locationMode);
  const manualLocation = useSearchStore((s) => s.manualLocation);
  const { cityLabel: detectedCityLabel } = useHomeLocationLabel();

  if (locationMode === "all") return undefined;
  if (locationMode === "city" && manualLocation) {
    return formatCity(manualLocation);
  }
  return detectedCityLabel || undefined;
}
