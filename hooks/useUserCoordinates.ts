import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import accountService from "@/http/account-api/account.services";
import { useLocationPermissionStore } from "@/stores/useLocationPermissionStore";

const CURRENT_POSITION_TIMEOUT_MS = 10000;

export type CoordinateSource = "profile" | "device" | null;

export interface UserCoordinates {
  latitude: number;
  longitude: number;
  source: CoordinateSource;
  city?: string;
  region?: string;
}

interface UseUserCoordinatesResult {
  coordinates: UserCoordinates | null;
  isLoading: boolean;
  error: string | null;
}

export function useUserCoordinates(): UseUserCoordinatesResult {
  const [deviceCoords, setDeviceCoords] = useState<UserCoordinates | null>(null);
  // Stays "unsettled" until the device lookup finishes (success, denial or error),
  // so consumers never see a loaded-but-empty gap between the profile and device
  // lookups (that gap made the one-shot default resolve to "All" on Android).
  const [deviceSettled, setDeviceSettled] = useState(false);
  const [deviceError, setDeviceError] = useState<string | null>(null);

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
    profileLng !== undefined &&
    profileLat !== null &&
    profileLng !== null;

  const isPermissionGranted = useLocationPermissionStore((s) => s.status === "granted");

  useEffect(() => {
    if (profileLoading || hasProfileCoords) return;

    let cancelled = false;

    async function fetchDeviceLocation() {
      setDeviceSettled(false);
      setDeviceError(null);

      try {
        // Never prompt here: the launch prompt / picker row own asking.
        const { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
        useLocationPermissionStore.getState().setPermission(status, canAskAgain);
        if (status !== "granted") {
          if (!cancelled) {
            setDeviceError("Location permission denied");
          }
          return;
        }

        // Android can hang or fail on a cold GPS fix; fall back to the last known fix.
        const position = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("timeout")), CURRENT_POSITION_TIMEOUT_MS),
          ),
        ]).catch(async (err) => {
          const lastKnown = await Location.getLastKnownPositionAsync();
          if (!lastKnown) throw err;
          return lastKnown;
        });

        if (!cancelled) {
          setDeviceCoords({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            source: "device",
          });
        }
      } catch {
        if (!cancelled) {
          setDeviceError("Unable to get current location");
        }
      } finally {
        if (!cancelled) {
          setDeviceSettled(true);
        }
      }
    }

    void fetchDeviceLocation();

    return () => {
      cancelled = true;
    };
  }, [profileLoading, hasProfileCoords, isPermissionGranted]);

  if (hasProfileCoords) {
    return {
      coordinates: {
        latitude: profileLat,
        longitude: profileLng,
        source: "profile",
        city: profile?.location?.city || undefined,
        region: profile?.location?.region || undefined,
      },
      isLoading: profileLoading,
      error: profileError ? "Failed to load profile location" : null,
    };
  }

  return {
    coordinates: deviceCoords,
    isLoading: profileLoading || !deviceSettled,
    error: deviceError,
  };
}
