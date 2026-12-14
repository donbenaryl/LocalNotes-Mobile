import { useEffect } from "react";
import { Alert } from "react-native";
import { useTranslation } from "react-i18next";
import { useEnableLocationPrompt } from "@/hooks/useEnableLocationPrompt";
import { useLocationPermissionStore } from "@/stores/useLocationPermissionStore";
import { useSearchStore } from "@/stores/useSearchStore";
import { shouldShowLaunchPrompt } from "@/utils/locationPermission";

/**
 * Every app launch, if the user has no home address and location is off
 * (even if rejected before), ask whether they want to enable it.
 */
export function useLocationLaunchPrompt(enabled = true): void {
  const { t } = useTranslation();
  const { action, profileLoaded, onEnable } = useEnableLocationPrompt(enabled);
  const alreadyPrompted = useLocationPermissionStore((s) => s.hasPromptedThisLaunch);
  const markPrompted = useLocationPermissionStore((s) => s.markPrompted);

  useEffect(() => {
    if (!shouldShowLaunchPrompt({ action, profileLoaded, alreadyPrompted })) return;
    markPrompted();

    Alert.alert(t("home.location.launchPromptTitle"), t("home.location.launchPromptMessage"), [
      { text: t("home.location.notNow"), style: "cancel" },
      {
        text:
          action === "settings"
            ? t("home.location.openSettings")
            : t("home.location.enableTitle"),
        onPress: () => {
          void onEnable().then((granted) => {
            if (granted) useSearchStore.getState().setLocationMode("auto");
          });
        },
      },
    ]);
  }, [action, profileLoaded, alreadyPrompted, markPrompted, onEnable, t]);
}
