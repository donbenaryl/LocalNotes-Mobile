export type LocationPermissionStatus =
  | "unknown"
  | "undetermined"
  | "denied"
  | "granted";

export type EnableLocationAction = "none" | "request" | "settings";

interface EnableLocationInput {
  status: LocationPermissionStatus;
  canAskAgain: boolean;
  hasProfileCoords: boolean;
}

/**
 * What the picker should offer when location may be off:
 * nothing (granted, home address set, or status not loaded yet),
 * an OS permission request, or a jump to system Settings.
 */
export function getEnableLocationAction({
  status,
  canAskAgain,
  hasProfileCoords,
}: EnableLocationInput): EnableLocationAction {
  if (hasProfileCoords || status === "granted" || status === "unknown") {
    return "none";
  }
  if (status === "undetermined" || canAskAgain) return "request";
  return "settings";
}

interface LaunchPromptInput {
  action: EnableLocationAction;
  profileLoaded: boolean;
  alreadyPrompted: boolean;
}

/** Ask once per app launch, after the profile (home address) is known. */
export function shouldShowLaunchPrompt({
  action,
  profileLoaded,
  alreadyPrompted,
}: LaunchPromptInput): boolean {
  return profileLoaded && !alreadyPrompted && action !== "none";
}
