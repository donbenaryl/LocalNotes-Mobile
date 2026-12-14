import * as Location from "expo-location";
import { create } from "zustand";
import type { LocationPermissionStatus } from "@/utils/locationPermission";

interface LocationPermissionStore {
  status: LocationPermissionStatus;
  canAskAgain: boolean;
  /** In-memory only: the launch prompt shows once per app start. */
  hasPromptedThisLaunch: boolean;
  markPrompted: () => void;
  setPermission: (status: LocationPermissionStatus, canAskAgain: boolean) => void;
  /** Reads the current permission without prompting. */
  refresh: () => Promise<void>;
  /** Prompts the OS; resolves true when granted. */
  request: () => Promise<boolean>;
}

export const useLocationPermissionStore = create<LocationPermissionStore>((set) => ({
  status: "unknown",
  canAskAgain: true,
  hasPromptedThisLaunch: false,
  markPrompted: () => set({ hasPromptedThisLaunch: true }),
  setPermission: (status, canAskAgain) => set({ status, canAskAgain }),
  refresh: async () => {
    try {
      const { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
      set({ status, canAskAgain });
    } catch {
      // keep previous status
    }
  },
  request: async () => {
    try {
      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      set({ status, canAskAgain });
      return status === "granted";
    } catch {
      return false;
    }
  },
}));
