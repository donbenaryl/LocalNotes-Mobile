import type { searchBusinessDTO } from "@/http/business-api/types";
import { distanceMilesToRadiusKm } from "@/utils/searchAdvancedFilters";

/** Business search filters by text and location only. */
export function buildBusinessSearchParams(
  query: string,
  coordinates: { latitude: number; longitude: number } | null | undefined,
  distanceMiles: number | null,
): searchBusinessDTO {
  if (!coordinates) return { query };
  return {
    query,
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    radiusKm: distanceMilesToRadiusKm(distanceMiles),
  };
}
