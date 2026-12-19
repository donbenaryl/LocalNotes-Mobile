import type { DiscoverCollectionsQuery } from "@/http/collection-api/types";

export interface CollectionDiscoverLocation {
  latitude: number;
  longitude: number;
  radiusKm: number;
}

/**
 * Filters for GET /collections/discover/. Always lists the viewer's own collections and, when a
 * location is set, also collections without a location (the backend returns them after the matches).
 */
export function buildCollectionDiscoverFilters(
  location: CollectionDiscoverLocation | null | undefined,
  query?: string,
): Omit<DiscoverCollectionsQuery, "page"> {
  const filters: Omit<DiscoverCollectionsQuery, "page"> = {
    include_own: true,
    include_unlocated: true,
  };
  if (query) filters.query = query;
  if (location) {
    filters.latitude = location.latitude;
    filters.longitude = location.longitude;
    filters.radius_km = location.radiusKm;
  }
  return filters;
}
