import { ExpoConfig, ConfigContext } from 'expo/config';
import { existsSync } from 'fs';
import { resolve } from 'path';

const IS_DEV = true;
// Keep SPLASH_TILE_SIZE in sync with constants/splash.ts (this config can't
// import local TS modules). Fractions = tile width / PNG width in the splash assets.
const SPLASH_TILE_SIZE = 120;
const SPLASH_TILE_FRACTION_IOS = 582 / 1152;
const SPLASH_TILE_FRACTION_ANDROID = 780 / 1152;
const PRODUCTION_API_URL = 'https://api.localnotesapp.com';
const PRODUCTION_WEB_APP_URL = 'https://app.localnotesapp.com';
const SHARE_LINK_PATH_PREFIXES = ['/list', '/user', '/businesses', '/offers', '/explore', '/smart-pick'];

const apiUrl = IS_DEV
  ? (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000')
  : PRODUCTION_API_URL;

// Web app URL used to hand off paid features (e.g. publishing an Offer) to
// the browser — payment processing must never happen inside the mobile app.
const webAppUrl = (
  process.env.EXPO_PUBLIC_WEB_APP_URL ?? PRODUCTION_WEB_APP_URL
).trim();

const googleWebClientId = (
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? ''
).trim();
const googleIosClientId = (
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? ''
).trim();
const googleIosUrlScheme = (() => {
  const explicit = (process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME ?? '').trim();
  if (explicit) return explicit;
  const match = googleIosClientId.match(
    /^([\w-]+)\.apps\.googleusercontent\.com$/,
  );
  return match ? `com.googleusercontent.apps.${match[1]}` : '';
})();

// Android push needs the Firebase config of the `com.localnotes.mobile` app.
// Without it the build still works, but no push token can be registered.
const googleServicesFile =
  process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
const hasGoogleServicesFile = existsSync(resolve(__dirname, googleServicesFile));

const LOCATION_WHEN_IN_USE =
  'LocalNotes uses your location while you use the app to show nearby recommendations. For example, Home can list cafes and shops near you, and Search can find lists around your current area.';

const PHOTO_LIBRARY_USAGE =
  'LocalNotes needs access to your photo library so you can choose a profile photo from Edit Profile.';

const CAMERA_USAGE =
  'LocalNotes needs access to your camera so you can take a new profile photo from Edit Profile.';

const FACE_ID_USAGE =
  'LocalNotes uses Face ID to unlock your account on this device.';

const CONTACTS_USAGE =
  'LocalNotes uses your contacts to show which of your friends are already on LocalNotes. Phone numbers are hashed before they leave your device and are never stored.';

const MICROPHONE_USAGE =
  'LocalNotes uses the microphone so you can dictate descriptions instead of typing them.';

const SPEECH_RECOGNITION_USAGE =
  'LocalNotes uses speech recognition to turn your voice into text for descriptions you dictate.';

const plugins: ExpoConfig['plugins'] = [
  './plugins/withOptionalPortraitFeature',
  [
    'expo-build-properties',
    {
      android: {
        enableMinifyInReleaseBuilds: true,
        enableShrinkResourcesInReleaseBuilds: true,
        // R8 was renaming/stripping WorkManager's Room-generated WorkDatabase_Impl
        // (instantiated by reflection), crashing release builds at launch via
        // androidx.startup.InitializationProvider.
        extraProguardRules: [
          '-keep class * extends androidx.room.RoomDatabase { *; }',
          '-keep class androidx.work.impl.WorkDatabase { *; }',
          '-keep class androidx.work.impl.WorkDatabase_Impl { *; }',
          '-keep class androidx.work.** { *; }',
          '-keep class * extends androidx.startup.Initializer { *; }',
        ].join('\n'),
        // Android 11+ package visibility: lets Linking.openURL resolve social apps.
        manifestQueries: {
          package: [
            'com.whatsapp',
            'com.facebook.orca',
            'com.instagram.android',
            'com.google.android.apps.maps',
            'com.waze',
          ],
          intent: [
            {
              action: 'android.intent.action.VIEW',
              data: { scheme: 'google.navigation' },
            },
            {
              action: 'android.intent.action.VIEW',
              data: { scheme: 'waze' },
            },
          ],
        },
      },
    },
  ],
  'expo-router',
  'expo-secure-store',
  // Pick video: on-device H.264 compression (no config needed; native rebuild required).
  'react-native-compressor',
  'expo-image',
  [
    // Voice dictation on multiline TextInputs (components/ui/VoiceInputButton).
    'expo-speech-recognition',
    {
      microphonePermission: MICROPHONE_USAGE,
      speechRecognitionPermission: SPEECH_RECOGNITION_USAGE,
    },
  ],
  [
    'expo-location',
    {
      locationWhenInUsePermission: LOCATION_WHEN_IN_USE,
      // Do not request Always permission; omit Always strings so Expo does not
      // inject generic "Allow $(PRODUCT_NAME) to access your location" copy.
      isIosBackgroundLocationEnabled: false,
      isAndroidBackgroundLocationEnabled: false,
    },
  ],
  [
    'expo-image-picker',
    {
      photosPermission: PHOTO_LIBRARY_USAGE,
      cameraPermission: CAMERA_USAGE,
      // Must NOT be false: that strips NSMicrophoneUsageDescription (iOS crash) and
      // blocks RECORD_AUDIO (Android) which voice dictation (expo-speech-recognition) needs.
      microphonePermission: MICROPHONE_USAGE,
    },
  ],
  [
    'expo-notifications',
    {
      icon: './assets/icon.png',
      color: '#141413',
      defaultChannel: 'default',
    },
  ],
  [
    // Splash is configured through this plugin since Expo SDK 55 (top-level `splash` / `ios.splash` are gone).
    // iOS uses a dedicated tile asset; resizeMode must be contain|cover (native is Android-only).
    'expo-splash-screen',
    {
      image: './assets/images/logo/ln-splash-tile-light.png',
      resizeMode: 'contain',
      backgroundColor: '#F7F3EC',
      // The PNG has padding/shadow around the tile, so size the image so the
      // visible tile equals SPLASH_TILE_SIZE (matches SplashOverlay's LnTile).
      imageWidth: Math.round(SPLASH_TILE_SIZE / SPLASH_TILE_FRACTION_ANDROID),
      dark: {
        image: './assets/images/logo/ln-splash-tile-dark.png',
        backgroundColor: '#161412',
      },
      ios: {
        image: './assets/images/logo/ln-splash-tile-ios-light.png',
        resizeMode: 'contain',
        backgroundColor: '#F7F3EC',
        imageWidth: Math.round(SPLASH_TILE_SIZE / SPLASH_TILE_FRACTION_IOS),
        dark: {
          image: './assets/images/logo/ln-splash-tile-ios-dark.png',
          backgroundColor: '#161412',
        },
      },
    },
  ],
  'expo-apple-authentication',
  [
    'expo-local-authentication',
    {
      faceIDPermission: FACE_ID_USAGE,
    },
  ],
  [
    'expo-contacts',
    {
      contactsPermission: CONTACTS_USAGE,
    },
  ],
  'expo-video',
  '@bacons/apple-targets',
];

if (googleIosUrlScheme) {
  plugins.push([
    '@react-native-google-signin/google-signin',
    { iosUrlScheme: googleIosUrlScheme },
  ]);
}

const iosInfoPlist: NonNullable<ExpoConfig['ios']>['infoPlist'] = {
  NSLocationWhenInUseUsageDescription: LOCATION_WHEN_IN_USE,
  NSPhotoLibraryUsageDescription: PHOTO_LIBRARY_USAGE,
  NSCameraUsageDescription: CAMERA_USAGE,
  NSFaceIDUsageDescription: FACE_ID_USAGE,
  NSContactsUsageDescription: CONTACTS_USAGE,
  NSMicrophoneUsageDescription: MICROPHONE_USAGE,
  NSSpeechRecognitionUsageDescription: SPEECH_RECOGNITION_USAGE,
  // Required for Linking.canOpenURL / reliable openURL to social share targets.
  LSApplicationQueriesSchemes: [
    'whatsapp',
    'fb-messenger',
    'instagram',
    'comgooglemaps',
    'waze',
  ],
};

if (IS_DEV) {
  iosInfoPlist.NSAppTransportSecurity = {
    NSAllowsArbitraryLoads: true,
  };
  iosInfoPlist.NSLocalNetworkUsageDescription =
    'Connect to local development server';
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: IS_DEV ? 'LocalNotes (Dev)' : 'LocalNotes',
  slug: IS_DEV ? 'LocalNotesMobile-dev' : 'LocalNotesMobile',
  owner: 'akaxcile99',
  version: '1.0.14',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  scheme: 'localnotes',
  ios: {
    supportsTablet: true,
    userInterfaceStyle: 'automatic',
    bundleIdentifier: IS_DEV
      ? 'com.localnotes.mobile.dev'
      : 'com.localnotes.mobile',
    appleTeamId: '89352784N7',
    usesAppleSignIn: true,
    ...(IS_DEV ? {} : { associatedDomains: [`applinks:${webAppHost}${process.env.ASSOCIATED_DOMAINS_DEV_MODE === '1' ? '?mode=developer' : ''}`] }),
    infoPlist: iosInfoPlist,
  },
  android: {
    userInterfaceStyle: 'automatic',
    ...(hasGoogleServicesFile ? { googleServicesFile } : {}),
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#ffffff',
    },
    package: IS_DEV ? 'com.localnotes.mobile.dev' : 'com.localnotes.mobile',
    ...(IS_DEV
      ? {}
      : {
          intentFilters: [
            {
              action: 'VIEW',
              autoVerify: true,
              data: SHARE_LINK_PATH_PREFIXES.map((pathPrefix) => ({
                scheme: 'https',
                host: webAppHost,
                pathPrefix,
              })),
              category: ['BROWSABLE', 'DEFAULT'],
            },
          ],
        }),
    predictiveBackGestureEnabled: false,
    config: {
      googleMaps: {
        apiKey: (process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '').trim(),
      },
    },
    permissions: [
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.CAMERA',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.USE_BIOMETRIC',
      'android.permission.USE_FINGERPRINT',
      'android.permission.READ_CONTACTS',
      'android.permission.RECORD_AUDIO',
    ],
    // expo-contacts' plugin adds WRITE_CONTACTS; we only read.
    // READ_MEDIA_* blocked so Play uses the system photo picker policy path.
    blockedPermissions: [
      'android.permission.WRITE_CONTACTS',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
    ],
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins,
  experiments: {
    typedRoutes: true,
  },
  extra: {
    apiUrl,
    webAppUrl,
    googleWebClientId,
    googleIosClientId,
    googleIosUrlScheme,
    eas: {
      projectId: '4acb42c5-b5a9-43e0-bbb8-57e527cb98be',
    },
  },
});
