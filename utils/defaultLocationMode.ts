export type DefaultLocationMode = "auto" | "city" | "all";

/**
 * Default location filter: profile home address, then device location
 * (both surface as `coordinates`), otherwise "all".
 */
export function resolveDefaultLocationMode(
  coordinates: { latitude: number; longitude: number } | null | undefined,
): "auto" | "all" {
  return coordinates ? "auto" : "all";
}
