import { Linking, Platform } from 'react-native';
import { toast } from '@/components/ui/Toast';

export type MapAppId = 'google' | 'apple' | 'waze';

export interface MapDestination {
  latitude: number;
  longitude: number;
  label: string;
}

export interface MapDirectionTarget {
  appUrl: string;
  fallbackUrl?: string;
}

export interface OpenMapAppMessages {
  appName: string;
  unavailable: string;
  failed: string;
  failedHint: string;
  errorTitle: string;
}

/** Apple Maps is iOS-only. Google Maps and Waze are offered on every platform. */
export function mapAppsForPlatform(platform: string): MapAppId[] {
  if (platform === 'ios') return ['google', 'apple', 'waze'];
  return ['google', 'waze'];
}

function googleWebDirections(latitude: number, longitude: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
}

function wazeWebDirections(latitude: number, longitude: number): string {
  return `https://waze.com/ul?ll=${latitude},${longitude}&navigate=yes`;
}

/** Turn-by-turn links from the user's current location. */
export function buildMapDirectionTarget(
  app: MapAppId,
  destination: MapDestination,
  platform: string,
): MapDirectionTarget {
  const { latitude, longitude, label } = destination;

  switch (app) {
    case 'google':
      if (platform === 'ios') {
        return {
          appUrl: `comgooglemaps://?daddr=${latitude},${longitude}&directionsmode=driving`,
          fallbackUrl: googleWebDirections(latitude, longitude),
        };
      }
      if (platform === 'android') {
        return {
          appUrl: `google.navigation:q=${latitude},${longitude}`,
          fallbackUrl: googleWebDirections(latitude, longitude),
        };
      }
      return { appUrl: googleWebDirections(latitude, longitude) };
    case 'apple':
      return {
        appUrl: `http://maps.apple.com/?daddr=${latitude},${longitude}&q=${encodeURIComponent(label)}&dirflg=d`,
      };
    case 'waze':
      return {
        appUrl: `waze://?ll=${latitude},${longitude}&navigate=yes`,
        fallbackUrl: wazeWebDirections(latitude, longitude),
      };
  }
}

async function openUrl(url: string, appName: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch (error) {
    console.error(`Failed to open ${appName}:`, error);
    return false;
  }
}

/**
 * Opens the native scheme when the app is installed, otherwise the https fallback.
 * On iOS, canOpenURL rejects when the scheme is missing from LSApplicationQueriesSchemes
 * even if the app is installed, so that rejection still tries the native URL.
 * Shows an error toast when neither URL can be opened.
 */
export async function openMapApp(
  app: MapAppId,
  destination: MapDestination,
  messages: OpenMapAppMessages,
  platform: string = Platform.OS,
): Promise<void> {
  const { appUrl, fallbackUrl } = buildMapDirectionTarget(app, destination, platform);

  let canOpenNative = false;
  try {
    canOpenNative = await Linking.canOpenURL(appUrl);
  } catch {
    canOpenNative = true;
  }

  if (canOpenNative && (await openUrl(appUrl, messages.appName))) return;

  if (
    fallbackUrl &&
    fallbackUrl !== appUrl &&
    (await openUrl(fallbackUrl, messages.appName))
  ) {
    return;
  }

  if (!canOpenNative && !fallbackUrl) {
    toast.error(messages.unavailable, { title: messages.errorTitle });
    return;
  }

  toast.error(messages.failedHint, { title: messages.failed });
}
