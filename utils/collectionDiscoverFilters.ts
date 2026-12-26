import {
  COLLECTION_FEED_MIN_ITEMS,
  type DiscoverCollectionsQuery,
  type ProfileCollectionsQuery,
} from "@/http/collection-api/types";

export interface CollectionDiscoverLocation {
  latitude: number;
  longitude: number;
  radiusKm: number;
}

/**
 * Filters for GET /collections/discover/. Always lists the viewer's own collections and, when a
 * location is set, also collections without a location (the backend returns them after the matches).
 * Other people's collections with too few items are hidden.
 */
export function buildCollectionDiscoverFilters(
  location: CollectionDiscoverLocation | null | undefined,
  query?: string,
): Omit<DiscoverCollectionsQuery, "page"> {
  const filters: Omit<DiscoverCollectionsQuery, "page"> = {
    include_own: true,
    include_unlocated: true,
    min_items: COLLECTION_FEED_MIN_ITEMS,
  };
  if (query) filters.query = query;
  if (location) {
    filters.latitude = location.latitude;
    filters.longitude = location.longitude;
    filters.radius_km = location.radiusKm;
  }
  return filters;
}

/** Query for a profile's collections; the backend exempts the owner from the item minimum. */
export function buildProfileCollectionsQuery(page: number): ProfileCollectionsQuery {
  return { page, min_items: COLLECTION_FEED_MIN_ITEMS };
}
