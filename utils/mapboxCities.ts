import { mapboxToken } from "@/http/environment.config";
import type { Location as GeoLocation } from "@/http/list-api/types";

export type MapboxFeature = Record<string, unknown>;

export function extractMapboxLocation(place: MapboxFeature): GeoLocation {
  const [longitude, latitude] = place.center as [number, number];
  const context = (place.context as Record<string, string>[] | undefined) ?? [];

  let city = place.text as string;
  let region = "";
  let country = "";

  context.forEach((item) => {
    if (item.id.startsWith("region")) region = item.text;
    if (item.id.startsWith("country")) country = item.text;
  });

  const placeType = place.place_type as string[];
  if (placeType.includes("region")) {
    region = place.text as string;
    city = place.text as string;
  } else if (placeType.includes("country")) {
    country = place.text as string;
    region = place.text as string;
    city = place.text as string;
  }

  return { city, region, country, latitude, longitude };
}

export interface CitySuggestion {
  id: string;
  primaryText: string;
  secondaryText: string;
  location: GeoLocation;
}

/**
 * City-only forward geocoding (Mapbox `types=place`). Used instead of Google
 * Places autocomplete for pickers that only need a city, avoiding per-request
 * Google billing.
 */
export async function searchMapboxCities(
  query: string,
  signal?: AbortSignal,
): Promise<CitySuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url =
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(trimmed)}.json` +
    `?access_token=${mapboxToken}&types=place&autocomplete=true&limit=5`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("City search failed");

  const data = (await response.json()) as { features?: MapboxFeature[] };
  return (data.features ?? []).map((feature) => {
    const location = extractMapboxLocation(feature);
    return {
      id: String(feature.id),
      primaryText: location.city,
      secondaryText: [location.region, location.country].filter(Boolean).join(", "),
      location,
    };
  });
}

/**
 * Reverse geocodes coordinates to the nearest place/locality/region/country.
 * Returns null when Mapbox has no match; throws on a missing token or HTTP error.
 */
export async function reverseGeocodeMapboxPlace(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<GeoLocation | null> {
  if (!mapboxToken) throw new Error("Mapbox token missing");

  const url =
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json` +
    `?access_token=${mapboxToken}&types=place,locality,region,country&limit=1`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Reverse geocoding failed");

  const data = (await response.json()) as { features?: MapboxFeature[] };
  const feature = data.features?.[0];
  return feature ? extractMapboxLocation(feature) : null;
}
