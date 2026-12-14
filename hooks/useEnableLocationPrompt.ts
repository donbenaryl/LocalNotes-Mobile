import { useCallback, useEffect } from "react";
import { AppState, Linking } from "react-native";
import { useQuery } from "@tanstack/react-query";
import accountService from "@/http/account-api/account.services";
import { useLocationPermissionStore } from "@/stores/useLocationPermissionStore";
import {
  getEnableLocationAction,
  type EnableLocationAction,
} from "@/utils/locationPermission";

interface UseEnableLocationPromptResult {
  action: EnableLocationAction;
  /** True once the profile (home address) has been fetched. */
  profileLoaded: boolean;
  /** Resolves true when location is now granted. */
  onEnable: () => Promise<boolean>;
}

export function useEnableLocationPrompt(enabled = true): UseEnableLocationPromptResult {
  const status = useLocationPermissionStore((s) => s.status);
  const canAskAgain = useLocationPermissionStore((s) => s.canAskAgain);
  const refresh = useLocationPermissionStore((s) => s.refresh);
  const request = useLocationPermissionStore((s) => s.request);

  const { data: profile, isSuccess: profileLoaded } = useQuery({
    queryKey: ["profile"],
    enabled,
    queryFn: async () => {
      const response = await accountService.fetchUser();
      return response.data?.data ?? null;
    },
  });
  const hasProfileCoords =
    profile?.location?.latitude != null && profile?.location?.longitude != null;

  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const action = getEnableLocationAction({ status, canAskAgain, hasProfileCoords });

  const onEnable = useCallback(async () => {
    if (action === "settings") {
      await Linking.openSettings();
      return false;
    }
    return request();
  }, [action, request]);

  return { action, profileLoaded, onEnable };
}
