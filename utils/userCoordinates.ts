export type CoordinateSource = "profile" | "device" | null;

export interface UserCoordinates {
  latitude: number;
  longitude: number;
  source: CoordinateSource;
  city?: string;
  region?: string;
}

export interface ProfileLocationInput {
  latitude?: number | null;
  longitude?: number | null;
  city?: string | null;
  region?: string | null;
}

/** Outcome of the one-shot device lookup; never throws so it can be cached as query data. */
export interface DeviceLocationResult {
  coordinates: UserCoordinates | null;
  error: string | null;
}

export interface ResolvedUserCoordinates {
  coordinates: UserCoordinates | null;
  isLoading: boolean;
  error: string | null;
}

/** Max age of a cached OS location fix we are willing to fall back to. */
export const LAST_KNOWN_FIX_MAX_AGE_MS = 10 * 60 * 1000;

/**
 * Profile home address wins; otherwise the shared device lookup. While either is still
 * unsettled the result is "loading" so consumers never see a loaded-but-empty gap.
 */
export function resolveUserCoordinates(
  profileLocation: ProfileLocationInput | null | undefined,
  profileLoading: boolean,
  profileError: boolean,
  device: DeviceLocationResult | undefined,
): ResolvedUserCoordinates {
  const latitude = profileLocation?.latitude;
  const longitude = profileLocation?.longitude;

  if (typeof latitude === "number" && typeof longitude === "number") {
    return {
      coordinates: {
        latitude,
        longitude,
        source: "profile",
        city: profileLocation?.city || undefined,
        region: profileLocation?.region || undefined,
      },
      isLoading: profileLoading,
      error: profileError ? "Failed to load profile location" : null,
    };
  }

  return {
    coordinates: device?.coordinates ?? null,
    isLoading: profileLoading || device === undefined,
    error: device?.error ?? null,
  };
}
