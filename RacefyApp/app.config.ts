import { ConfigContext, ExpoConfig } from 'expo/config';
import * as fs from 'fs';
import * as path from 'path';
import { version as appVersion } from './package.json';

// App variant: `production` is the store app (com.racefy.app, racefy.io);
// `staging` is a separate app (com.racefy.app.staging, app.dev.racefy.io) so both
// can be installed side by side. Set in eas.json per profile.
const IS_STAGING = process.env.APP_VARIANT === 'staging';

// EAS sets EAS_BUILD_PROFILE. Release builds ship only real-device ABIs; local builds and the
// dev client keep x86/x86_64 so they still run on emulators.
const IS_EAS_RELEASE_BUILD =
  !!process.env.EAS_BUILD_PROFILE && process.env.EAS_BUILD_PROFILE !== 'development';
const VARIANT = IS_STAGING
  ? {
      name: 'Racefy Beta',
      appId: 'com.racefy.app.staging',
      scheme: 'racefy-staging',
      linkHost: 'app.dev.racefy.io',
      iosIcon: './assets/icon-ios-staging.png',
      iconBackground: '#f59e0b',
      firebaseSuffix: '-staging',
    }
  : {
      name: 'Racefy',
      appId: 'com.racefy.app',
      scheme: 'racefy',
      linkHost: 'racefy.io',
      iosIcon: './assets/icon-ios.png',
      iconBackground: '#10b981',
      firebaseSuffix: '',
    };

// Decode Firebase config files from base64 EAS env vars (or use existing local files).
// Each variant has its own file (google-services-staging.json, ...), because the
// Firebase app is registered per bundle ID / package.
// Runs both locally (when files exist on disk) and on EAS servers (when env vars are set).
const decodeFirebaseConfig = (envVar: string, outputFile: string): string | undefined => {
  const outputPath = path.resolve(__dirname, outputFile);
  if (fs.existsSync(outputPath)) return `./${outputFile}`;
  // Dynamic by design: this helper is called with different env var names
  // (Firebase config keys), so a static process.env.X access isn't possible.
  // eslint-disable-next-line expo/no-dynamic-env-var
  const base64 = process.env[envVar];
  if (!base64) return undefined;
  try {
    fs.writeFileSync(outputPath, Buffer.from(base64, 'base64').toString('utf-8'));
    return `./${outputFile}`;
  } catch {
    return undefined;
  }
};

const iosGoogleServicesFile = decodeFirebaseConfig(
  'GOOGLE_SERVICE_INFO_PLIST',
  `GoogleService-Info${VARIANT.firebaseSuffix}.plist`,
);
const androidGoogleServicesFile = decodeFirebaseConfig(
  'GOOGLE_SERVICES_JSON',
  `google-services${VARIANT.firebaseSuffix}.json`,
);

// Determine API URL based on APP_ENV
const getApiUrl = (): string => {
  const env = process.env.APP_ENV || 'production';

  if (env === 'staging') {
    return process.env.API_STAGING_URL || 'https://app.dev.racefy.io/api';
  }

  return process.env.API_PRODUCTION_URL || 'https://racefy.io/api';
};

// Firebase config files are decoded from EAS env vars by scripts/decode-firebase-config.js
// For local dev, place google-services.json and GoogleService-Info.plist manually

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: VARIANT.name,
  slug: 'RacefyApp',
  // Single source of truth - bump it with `npm run release:{patch,minor,major}`,
  // which also commits and tags. iOS buildNumber / Android versionCode are NOT
  // here on purpose: eas.json has `appVersionSource: "remote"`, so EAS keeps
  // those counters and increments them itself (`eas build:version:get`).
  version: appVersion,
  orientation: 'portrait',
  // Same glyph on both variants; staging swaps the emerald background for amber
  // (Android does it via adaptiveIcon.backgroundColor, iOS needs a separate file).
  icon: VARIANT.iosIcon,
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  scheme: VARIANT.scheme,
  splash: {
    image: './assets/splash-logo.png',
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  ios: {
    // iPhone only: App Store requires 13" iPad screenshots when tablets are supported (decision 2026-12-13)
    supportsTablet: false,
    bundleIdentifier: VARIANT.appId,
    // Sign in with Apple entitlement (App Store guideline 4.8: required next to Google sign-in)
    usesAppleSignIn: true,
    ...(iosGoogleServicesFile ? { googleServicesFile: iosGoogleServicesFile } : {}),
    associatedDomains: [`applinks:${VARIANT.linkHost}`],
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'Racefy needs access to your location to track your activities and show your route on the map.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'Racefy needs access to your location to track your activities in the background and show your route on the map.',
      NSLocationAlwaysUsageDescription:
        'Racefy needs access to your location to track your activities in the background.',
      NSMotionUsageDescription: 'Racefy uses motion data to improve activity tracking accuracy.',
      NSCameraUsageDescription:
        'Racefy needs camera access to take photos and videos for your activities and posts.',
      NSMicrophoneUsageDescription:
        'Racefy needs microphone access to record voice cheers for athletes you watch live and audio for your videos.',
      NSPhotoLibraryUsageDescription:
        'Racefy needs photo library access to select photos and videos from your gallery.',
      NSPhotoLibraryAddUsageDescription:
        'Racefy needs permission to save photos and videos to your photo library.',
      NSHealthShareUsageDescription:
        'Racefy reads heart rate data from your smartwatch to enrich your activities.',
      // Required for background location tracking and push notifications
      UIBackgroundModes: ['location', 'fetch', 'remote-notification', 'audio'],
      // Google Sign-In iOS URL scheme (reversed client ID)
      ...(process.env.GOOGLE_IOS_CLIENT_ID
        ? {
            CFBundleURLTypes: [
              {
                CFBundleURLSchemes: [
                  process.env.GOOGLE_IOS_CLIENT_ID.split('.').reverse().join('.'),
                ],
              },
            ],
          }
        : {}),
    },
    config: {
      usesNonExemptEncryption: false,
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/icon-foreground.png',
      backgroundColor: VARIANT.iconBackground,
    },
    edgeToEdgeEnabled: true,
    // Keep the app out of Google's cloud backup. The expo-secure-store rules only
    // exclude the Keystore-backed prefs; the SQLite tracking DB (GPS tracks, heart
    // rate) and AsyncStorage (caches, logs) would otherwise go to Google Drive.
    // The server is the source of truth, so nothing worth restoring is lost.
    // Not covered: on Android 12+ some manufacturers still copy app data in a direct
    // device-to-device transfer despite this flag — closing that needs our own
    // `dataExtractionRules` (a config plugin replacing the secure-store one).
    allowBackup: false,
    package: VARIANT.appId,
    ...(androidGoogleServicesFile ? { googleServicesFile: androidGoogleServicesFile } : {}),
    permissions: [
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'FOREGROUND_SERVICE',
      'FOREGROUND_SERVICE_LOCATION',
      'CAMERA',
      // Voice cheers recorded by spectators of a live broadcast
      'RECORD_AUDIO',
      'READ_EXTERNAL_STORAGE',
      'WRITE_EXTERNAL_STORAGE',
      'VIBRATE',
      'POST_NOTIFICATIONS',
      'android.permission.health.READ_HEART_RATE',
      // Battery-optimization exemption prompt for reliable background GPS
      // (allowed by Play policy for fitness trackers — declare in Play Console)
      'REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
      // End-of-rest signal in strength training: without it Android 12+ makes the
      // scheduled notification approximate, minutes late. Off by default on new
      // installs of Android 14+, where the battery exemption above does the same.
      // Not USE_EXACT_ALARM: Play allows that one only for alarms, timers and calendars.
      'SCHEDULE_EXACT_ALARM',
    ],
    // "Display over other apps" comes with the prebuild template for React Native's
    // development overlay; nothing in the app draws over other apps. Removed from
    // release builds — the debug manifest declares it on its own, so development
    // builds keep it.
    // READ/WRITE_EXTERNAL_STORAGE stay on purpose: expo-image-picker asks for them
    // on Android 12 and older (gallery) and 9 and older (camera); without them the
    // request comes back denied and nothing can be picked. On newer systems they do
    // nothing — READ is merged with maxSdkVersion 32, WRITE is ignored from Android 11.
    blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'],
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        // Only the paths the app has a screen for. assetlinks.json has no path filter,
        // so anything claimed here is taken away from the browser — keep it in step with
        // `linking.config` (AppNavigator) and the API's `config/app_links.php`.
        data: [
          { path: '/messages' },
          { pathPrefix: '/messages/' },
          { pathPrefix: '/event-invitations/' },
          { path: '/login' },
          { path: '/register' },
          { path: '/forgot-password' },
          { path: '/reset-password' },
        ].map((match) => ({ scheme: 'https', host: VARIANT.linkHost, ...match })),
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    './plugins/withLargeHeap',
    './plugins/withGradleHeap',
    'expo-sqlite',
    'expo-apple-authentication',
    // Delivers activities saved offline while the app is closed (services/finishSyncBackgroundTask).
    // iOS: adds the `processing` background mode + BGTaskSchedulerPermittedIdentifiers.
    'expo-background-task',
    [
      'expo-build-properties',
      {
        android: {
          minSdkVersion: 26,
          // R8: strips unused Java/Kotlin code and obfuscates; library consumer rules
          // (Mapbox, RevenueCat, Reanimated, Expo modules…) keep what they reflect on.
          enableMinifyInReleaseBuilds: true,
          // Drops resources nothing references (only possible together with R8).
          enableShrinkResourcesInReleaseBuilds: true,
          // Classes found only by name at runtime, which R8 cannot see being used:
          // - RNHeadlessAppLoader: expo-modules-core picks it by Class.forName() from a
          //   manifest meta-data value; without it background tasks (location, background
          //   sync) cannot start JS while the app is closed. Its consumer rules keep only
          //   the @DoNotStrip constructor, not the class — found by a smoke test on an
          //   emulator (ClassNotFoundException in logcat).
          extraProguardRules: [
            '-keep class expo.modules.adapters.react.apploader.RNHeadlessAppLoader { *; }',
          ].join('\n'),
          // x86/x86_64 exist only for emulators; in an APK they almost double the native libs.
          ...(IS_EAS_RELEASE_BUILD && { buildArchs: ['armeabi-v7a', 'arm64-v8a'] }),
        },
        ios: {
          // GoogleSignIn 9.2+ -> AppCheckCore 11.3 pulls in Swift deps that don't define
          // modules; without modular headers `pod install` fails on EAS (static libs).
          extraPods: [
            { name: 'GoogleUtilities', modular_headers: true },
            { name: 'RecaptchaInterop', modular_headers: true },
          ],
        },
      },
    ],
    [
      'expo-font',
      {
        android: {
          fonts: [
            {
              fontFamily: 'Barlow',
              fontDefinitions: [
                { path: './assets/fonts/Barlow_400Regular.ttf', weight: 400 },
                { path: './assets/fonts/Barlow_500Medium.ttf', weight: 500 },
                { path: './assets/fonts/Barlow_600SemiBold.ttf', weight: 600 },
                { path: './assets/fonts/Barlow_700Bold.ttf', weight: 700 },
                { path: './assets/fonts/Barlow_800ExtraBold.ttf', weight: 800 },
                {
                  path: './assets/fonts/Barlow_400Regular_Italic.ttf',
                  weight: 400,
                  style: 'italic',
                },
                {
                  path: './assets/fonts/Barlow_600SemiBold_Italic.ttf',
                  weight: 600,
                  style: 'italic',
                },
              ],
            },
          ],
        },
        ios: {
          fonts: [
            './assets/fonts/Barlow_400Regular.ttf',
            './assets/fonts/Barlow_500Medium.ttf',
            './assets/fonts/Barlow_600SemiBold.ttf',
            './assets/fonts/Barlow_700Bold.ttf',
            './assets/fonts/Barlow_800ExtraBold.ttf',
            './assets/fonts/Barlow_400Regular_Italic.ttf',
            './assets/fonts/Barlow_600SemiBold_Italic.ttf',
          ],
        },
      },
    ],
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission:
          'Racefy needs access to your location to track your activities.',
        locationAlwaysPermission:
          'Racefy needs background location access to track activities even when the app is in the background.',
        locationWhenInUsePermission:
          'Racefy needs location access to track your activities and show your route.',
        // Android tracking uses foreground service (persistent notification) - no background permission needed
        isAndroidBackgroundLocationEnabled: false,
        // Enable background location for iOS
        isIosBackgroundLocationEnabled: true,
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'Racefy needs access to your photos to add images to activities and posts.',
        cameraPermission: 'Racefy needs camera access to take photos for your activities.',
      },
    ],
    '@react-native-community/datetimepicker',
    'expo-video',
    'expo-secure-store',
    '@rnmapbox/maps',
    ['react-native-health-connect', { requestPermissionsActivity: false }],
    [
      'react-native-health',
      {
        healthSharePermission:
          'Racefy reads heart rate data from your smartwatch to enrich your activities.',
      },
    ],
    '@react-native-google-signin/google-signin',
    [
      'expo-notifications',
      {
        icon: './assets/notification-icon.png',
        color: '#10b981',
        defaultChannel: 'default',
      },
    ],
  ],
  extra: {
    appEnv: process.env.APP_ENV || 'production',
    appVariant: IS_STAGING ? 'staging' : 'production',
    linkHost: VARIANT.linkHost,
    apiLocalIp: process.env.API_LOCAL_IP || '192.168.1.100',
    apiLocalPort: process.env.API_LOCAL_PORT || '8080',
    apiUrl: getApiUrl(),
    apiStagingUrl: process.env.API_STAGING_URL || 'https://app.dev.racefy.io/api',
    useStagingInDev: process.env.USE_STAGING_IN_DEV === 'true',
    xdebugEnabled: process.env.XDEBUG_ENABLED === 'true',
    mapboxAccessToken: process.env.MAPBOX_ACCESS_TOKEN || null,
    mapboxEnabled: process.env.MAPBOX_ENABLED !== 'false', // Default to true
    // Debug logging configuration
    logEnabled: process.env.LOG_ENABLED === 'true',
    logLevel: process.env.LOG_LEVEL || 'error',
    logPersist: process.env.LOG_PERSIST !== 'false',
    logMaxEntries: parseInt(process.env.LOG_MAX_ENTRIES || '2000', 10),
    logCategories: process.env.LOG_CATEGORIES || 'all',
    logConsoleOutput: process.env.LOG_CONSOLE_OUTPUT !== 'false',
    // Google Sign-In
    googleWebClientId: process.env.GOOGLE_WEB_CLIENT_ID || '',
    googleIosClientId: process.env.GOOGLE_IOS_CLIENT_ID || '',
    // RevenueCat
    revenueCatAppleApiKey: process.env.REVENUECAT_APPLE_API_KEY || '',
    revenueCatGoogleApiKey: process.env.REVENUECAT_GOOGLE_API_KEY || '',
    eas: {
      projectId: '6eab0c85-bf5b-4308-96e2-15fcd9c780fe',
    },
  },
});
