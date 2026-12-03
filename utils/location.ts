type CityLike = {
  city?: string | null;
  region?: string | null;
  country?: string | null;
};

/** City name only. Falls back to region, then country, when city is missing. */
export function formatCity(location?: CityLike | null): string {
  if (!location) return "";
  return (
    location.city?.trim() ||
    location.region?.trim() ||
    location.country?.trim() ||
    ""
  );
}

type AddressLike = CityLike & {
  street_address?: string | null;
  postal_code?: string | null;
};

/**
 * Complete address: street, city, region, postal code. Used where branches of the
 * same business can share a city. Falls back to the city-level label.
 */
export function formatFullAddress(location?: AddressLike | null): string {
  if (!location) return "";
  const full = [
    location.street_address,
    location.city,
    location.region,
    location.postal_code,
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(", ");
  return full || formatCity(location);
}

/**
 * Best-effort city from a free-text address such as
 * "123 Main St, Austin, TX 78701, USA". Used only when no structured city exists.
 */
export function extractCityFromAddress(address?: string | null): string {
  if (!address) return "";
  const parts = address
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];

  const isStateOrZip = (part: string) =>
    /^[A-Z]{2}(\s+\d{4,6}(-\d{4})?)?$/.test(part) || /^\d{4,6}(-\d{4})?$/.test(part);

  // Drop trailing country / state+zip segments, then take the last remaining one.
  let end = parts.length;
  if (end > 2 && /^(usa|us|united states|united states of america)$/i.test(parts[end - 1])) {
    end -= 1;
  }
  while (end > 1 && isStateOrZip(parts[end - 1])) end -= 1;

  return parts[end - 1] === parts[0] && parts.length > 1 ? parts[1] : parts[end - 1];
}
