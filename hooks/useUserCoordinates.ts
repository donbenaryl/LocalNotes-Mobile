import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import accountService from "@/http/account-api/account.services";
import { useLocationPermissionStore } from "@/stores/useLocationPermissionStore";
import {
  LAST_KNOWN_FIX_MAX_AGE_MS,
  resolveUserCoordinates,
  type DeviceLocationResult,
} from "@/utils/userCoordinates";

export type {
  CoordinateSource,
  UserCoordinates,
} from "@/utils/userCoordinates";

const CURRENT_POSITION_TIMEOUT_MS = 10000;
const DEVICE_LOCATION_STALE_TIME_MS = 5 * 60 * 1000;

async function lookupDeviceLocation(): Promise<DeviceLocationResult> {
  try {
    // Never prompt here: the launch prompt / picker row own asking.
    const { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
    useLocationPermissionStore.getState().setPermission(status, canAskAgain);
    if (status !== "granted") {
      return { coordinates: null, error: "Location permission denied" };
    }

    // Android can hang or fail on a cold GPS fix; fall back to a recent last known fix.
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const position = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error("timeout")), CURRENT_POSITION_TIMEOUT_MS);
      }),
    ])
      .catch(async (err) => {
        const lastKnown = await Location.getLastKnownPositionAsync({
          maxAge: LAST_KNOWN_FIX_MAX_AGE_MS,
        });
        if (!lastKnown) throw err;
        return lastKnown;
      })
      .finally(() => clearTimeout(timeoutId));

    return {
      coordinates: {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        source: "device",
      },
      error: null,
    };
  } catch {
    return { coordinates: null, error: "Unable to get current location" };
  }
}

interface UseUserCoordinatesResult {
  coordinates: ReturnType<typeof resolveUserCoordinates>["coordinates"];
  isLoading: boolean;
  error: string | null;
}

/**
 * Profile home address, else device location. The device lookup is a shared query, so every
 * consumer (Home, feed hooks, label) settles on the same fix at the same moment instead of each
 * instance racing its own lookup.
 */
export function useUserCoordinates(): UseUserCoordinatesResult {
  const {
    data: profile,
    isLoading: profileLoading,
    error: profileError,
  } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const response = await accountService.fetchUser();
      return response.data?.data ?? null;
    },
  });

  const profileLat = profile?.location?.latitude;
  const profileLng = profile?.location?.longitude;
  const hasProfileCoords =
    profileLat !== undefined &&
    profileLat !== null &&
    profileLng !== undefined &&
    profileLng !== null;

  const isPermissionGranted = useLocationPermissionStore((s) => s.status === "granted");

  const { data: device } = useQuery({
    // Re-runs when permission flips to granted (e.g. after the launch prompt).
    queryKey: ["device-location", isPermissionGranted],
    queryFn: lookupDeviceLocation,
    enabled: !profileLoading && !hasProfileCoords,
    staleTime: DEVICE_LOCATION_STALE_TIME_MS,
    // The first lookup flips the permission store, which changes the key; keep the previous
    // fix meanwhile so consumers don't see coordinates vanish and refetch the feed twice.
    placeholderData: (previous) => previous,
    retry: false,
  });

  return resolveUserCoordinates(
    profile?.location,
    profileLoading,
    Boolean(profileError),
    device,
  );
}
