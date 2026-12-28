# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Racefy Mobile is a React Native/Expo fitness and sports community app. It connects to a Laravel API backend and provides features for activity tracking (GPS), social feed, events, and user profiles.

## Branch Tracker (`BRANCHES.md`)

`BRANCHES.md` in the repo root tracks which branches are waiting to be merged into
`main` and what still needs to be verified **on a device** before that happens. This
codebase regularly reaches "green tsc/eslint/jest but never opened on a phone" — the
tracker exists so that gap stays visible.

**Read it** at the start of any session that asks "what's left to do", before merging
anything into `main`, and before planning a release. It is more current than the git
log, because it also records what is already on `main` but unverified.

**Update it** in the same change that:
- merges a branch into `main` → move the entry from "W toku" to "Historia" with a date
- creates a branch that will need runtime verification → add the entry immediately
- finishes a verification step → tick the checkbox (only after checking on a device)

Edit it on `main` at merge time, not on feature branches — that avoids conflicts.
Private/working notes (raw analyses, prompts for the API team) stay in the gitignored
`.notes/`; `BRANCHES.md` holds only what everyone cloning the repo should see.

## Quick Reference & Shortcuts

**NEW: PHPStorm Users** → See `RacefyApp/QUICKSTART_PHPSTORM.md` for 2-minute setup guide!

### Most Used Commands
```bash
# Development
cd RacefyApp && npm run start:adb       # Start with adb reverse (recommended for USB devices)
cd RacefyApp && npx expo start          # Start dev server (standard)
cd RacefyApp && npm run android         # Run on Android

# Building
cd RacefyApp && eas build --platform android --profile staging     # Build staging APK
cd RacefyApp && eas build --platform android --profile production  # Build production AAB
cd RacefyApp && eas build --platform ios --profile production      # Build iOS for TestFlight (production API)
cd RacefyApp && eas submit --platform ios --latest                 # Submit iOS build to TestFlight

# Environment Variables Management
eas env:list production --include-sensitive                         # List production env vars
eas env:list preview --include-sensitive                            # List staging env vars
eas env:create --name NAME --value "VALUE" --scope project --type string --visibility secret --environment production --non-interactive  # Add secret
```

### App Variants (production vs staging)

`APP_VARIANT` (set per profile in `eas.json`) picks the app identity in `app.config.ts`,
so the store app and a test build can be installed side by side:

| | production (default) | staging (`APP_VARIANT=staging`) |
|---|---|---|
| Profiles | `production`, `production-apk`, `development` | `staging` |
| Bundle ID / package | `com.racefy.app` | `com.racefy.app.staging` |
| Name / icon | Racefy, emerald icon | Racefy Beta, amber icon (`icon-ios-staging.png`, Android adaptive background) |
| Scheme | `racefy://` | `racefy-staging://` |
| Universal / App Links | `racefy.io` | `app.dev.racefy.io` |
| API (`APP_ENV`) | `https://racefy.io/api` | `https://app.dev.racefy.io/api` |
| Firebase files | `google-services.json`, `GoogleService-Info.plist` | `google-services-staging.json`, `GoogleService-Info-staging.plist` |

The staging variant is a separate app everywhere it is registered: it needs its own
Firebase apps (files go into the EAS `preview` environment as `GOOGLE_SERVICES_JSON` /
`GOOGLE_SERVICE_INFO_PLIST`), Google OAuth clients (package + SHA-1, iOS client ID),
an Apple App ID with the same capabilities, and — for purchases — its own RevenueCat app.
`AppNavigator` linking prefixes are read from the resolved config (`scheme`, `extra.linkHost`).

The API URLs are pinned per profile in `eas.json` (`API_PRODUCTION_URL` on `production`
and `production-apk`, `API_STAGING_URL` on `staging`). A profile's `env` block wins over
EAS server environment variables (`eas-cli` merges `{...serverEnvVars, ...profile.env}`),
so the old `API_PRODUCTION_URL` secret on EAS no longer influences builds. Local `.env`
matters only for `expo start` / local builds.

### Important Paths
- API Service: `RacefyApp/src/services/api/` (`base.ts` = `request()`, one mixin per domain; `services/api.ts` only re-exports)
- API Types: `RacefyApp/src/types/api/` (one file per domain, `index.ts` re-exports all — import from `types/api`)
- Navigation: `RacefyApp/src/navigation/AppNavigator.tsx`
- Theme: `RacefyApp/src/theme/`
- Translations: `RacefyApp/src/i18n/locales/`
- UI Patterns: `RacefyApp/docs/UI_PATTERNS.md`
- Local Dev Network: `RacefyApp/docs/LOCAL_DEV_NETWORK.md`
- PHPStorm Setup: `RacefyApp/docs/PHPSTORM_SETUP.md`
- iOS Video Crash Fix: `RacefyApp/docs/IOS_VIDEO_CRASH_FIX.md`
- Local Build Guide: `RacefyApp/docs/LOCAL_BUILD_SETUP.md`
- iOS Build Guide: `RacefyApp/docs/IOS_BUILD_GUIDE.md`
- App Store Privacy declaration (check on every SDK/permission/data change): `RacefyApp/docs/APP_STORE_PRIVACY.md`

### Expo Dashboard Links
- Project: https://expo.dev/accounts/sebastiantarka/projects/RacefyApp
- Builds: https://expo.dev/accounts/sebastiantarka/projects/RacefyApp/builds

### Test Accounts
```
Email: test@racefy.test / Password: password
Email: demo@racefy.test / Password: password
```

## Commands

```bash
# Development
cd RacefyApp && npm run start:adb       # Start with adb reverse (for USB-connected devices)
cd RacefyApp && npx expo start          # Start Expo dev server
cd RacefyApp && npx expo start --clear  # Start with cache cleared
cd RacefyApp && npm run android         # Run on Android emulator
cd RacefyApp && npm run ios             # Run on iOS simulator
cd RacefyApp && npm run web             # Run in browser

# Checks (the same four run in CI: .github/workflows/ci.yml)
cd RacefyApp && npm run typecheck       # tsc --noEmit
cd RacefyApp && npm run lint            # eslint with a --max-warnings ratchet
cd RacefyApp && npx knip                # unused files, exports, dependencies — must exit 0
cd RacefyApp && npm test                # jest; needs the Node from .nvmrc (better-sqlite3 is native)

# Install Expo-compatible packages (preferred over npm install)
cd RacefyApp && npx expo install <package>
```

## Architecture

### Tech Stack
- React Native 0.81+ with Expo SDK 54
- TypeScript with strict mode
- React Navigation 7.x (bottom tabs + native stack)
- i18next for internationalization (en/pl)

### Source Structure (RacefyApp/src/)
- `config/api.ts` - API URL configuration with platform-aware base URLs
- `services/api/` - API client: `base.ts` (request, token, dedupe, timeout) + one mixin per domain
- `hooks/` - React hooks for auth, feed, events, permissions, live activity tracking
- `navigation/` - AppNavigator with MainTabs and Auth modal stack
- `screens/auth/` - Login/Register screens
- `screens/main/` - Home, Feed, Events, Profile, ActivityRecording
- `screens/details/` - Detail screens (EventDetail, ActivityDetail, UserProfile)
- `screens/settings/` - Settings screen
- `components/` - Reusable UI components (Button, Input, Card, Avatar, ScreenHeader, etc.)
- `theme/` - Colors (emerald primary #10b981), spacing, typography tokens
- `types/api/` - TypeScript interfaces matching Laravel API, one file per domain
- `i18n/` - Translation setup and locale files
- `docs/` - Internal documentation (UI_PATTERNS.md, LOCAL_BUILD_SETUP.md)

### Key Patterns

**Authentication**: `useAuth` hook provides context with user state, login/register/logout. Token stored in AsyncStorage as `@racefy_token`. On login/app start, user preferences (language, theme) are synced from server.

**Language Sync**: Language preference is stored locally in AsyncStorage (`@racefy_language`) for instant app start, then synced with server preferences when user is authenticated.

**API Configuration**: Platform-aware URL detection in `config/api.ts`:
- Android Emulator: `http://10.0.2.2:8080/api`
- iOS Simulator: `http://localhost:8080/api`
- Physical device with adb reverse: `http://localhost:8080/api` (when `API_LOCAL_IP=localhost`)
- Physical device via WiFi: Uses `API_LOCAL_IP` from `.env` (e.g., `http://192.168.1.100:8080/api`)

**API Service** (`services/api/base.ts`, domain methods in `services/api/<domain>.ts`): Single `request<T>(endpoint, options)` method for all API calls:
- Auto-detects FormData and skips Content-Type header (browser sets it with boundary)
- Adds Authorization, Accept, Accept-Language headers automatically
- Appends Xdebug trigger when enabled (for PHP debugging)
- Parses JSON response and throws on error
- Deduplicates concurrent identical GETs (same endpoint → one shared Promise)

```typescript
// JSON request
async getEvents(): Promise<Types.Event[]> {
  const response = await this.request<Types.ApiResponse<Types.Event[]>>('/events');
  return response.data;
}

// FormData upload (same method, auto-detected)
async uploadAvatar(imageUri: string): Promise<Types.User> {
  const formData = new FormData();
  formData.append('avatar', { uri: imageUri, type: 'image/jpeg', name: 'avatar.jpg' } as any);

  const result = await this.request<Types.ApiResponse<Types.User>>(
    '/profile/avatar',
    { method: 'POST', body: formData }
  );
  return result.data;
}
```

**Live Activity Tracking**: `useLiveActivity` hook manages GPS tracking with:
- Server sync every 30 seconds via `/activities/{id}/points`
- Pause/resume support with duration tracking
- Local distance calculation using Haversine formula
- Auto-recovery of existing active activity on app restart

**Navigation Structure**:
```
RootStack
├── Main (Bottom Tabs)
│   ├── Home
│   ├── Feed (auth required)
│   ├── Events
│   └── Profile (auth required)
└── Auth (Modal Stack)
    ├── Login
    └── Register
```

**Logging**: Always use the logger service instead of console.log/console.error/console.warn:
```typescript
import { logger } from '../services/logger';

// By log level
logger.debug('category', 'Debug message', { context: 'optional' });
logger.info('category', 'Info message', { userId: 123 });
logger.warn('category', 'Warning message');
logger.error('category', 'Error message', { error: err });

// Category shortcuts
logger.gps('GPS fix acquired', { lat, lon, accuracy });
logger.api('API request completed', { endpoint, duration });
logger.auth('User logged in', { userId, username });
logger.activity('Activity started', { activityId, sportType });
logger.nav('Navigated to screen', { screen: 'Home' });
```

**Available Categories**: `gps`, `api`, `auth`, `activity`, `navigation`, `general`

**Log Levels**: `debug` (most verbose), `info`, `warn`, `error` (least verbose)

**Features**:
- Stores logs locally in AsyncStorage (up to 2000 entries)
- Can be enabled/disabled via `.env` (LOG_ENABLED, LOG_LEVEL, LOG_CATEGORIES)
- Logs can be sent to backend via `/api/debug/logs` endpoint
- Includes device info, session ID, and timestamps
- Auto-rotates logs to prevent storage bloat
- Console output is configurable (LOG_CONSOLE_OUTPUT)

**Where to find logs**: Settings → Developer → Debug Logs (when LOG_ENABLED=true)

**What a log may contain** (`services/logSanitizer.ts`, applied to everything stored, printed and sent):
secrets are removed by field name and by shape (Sanctum tokens, JWTs, `?token=` in URLs), e-mail / phone /
address fields are replaced by their length, and coordinates (`lat`, `lng`, `latitude`, `coordinates`…) are
rounded to ~1 km in release builds (exact in `__DEV__`). The rules go by field name, so never pass a person's
name or free text (bio, message, comment) as log context.

## UI Conventions

For detailed UI patterns, see `RacefyApp/docs/UI_PATTERNS.md`.

**Screen Headers**: Use `ScreenHeader` component for consistent headers:
```tsx
<ScreenHeader title={t('screen.title')} showBack onBack={() => navigation.goBack()} />
```

**Theming**: Always use `useTheme()` hook for colors:
```tsx
const { colors } = useTheme();
<View style={{ backgroundColor: colors.cardBackground }}>
```

**Translations**: Never hardcode strings, use i18n:
```tsx
const { t } = useTranslation();
<Text>{t('screen.title')}</Text>
```

**Spacing**: Use theme tokens from `spacing` object (xs=4, sm=8, md=16, lg=24, xl=32).

**Card Lists**: Cards have built-in `marginBottom: spacing.md`. Lists use `paddingHorizontal: spacing.md`.

## Environment Setup

Copy `.env.example` to `.env` in RacefyApp/ and configure local API access:

```bash
# For USB-connected devices (recommended - uses adb reverse)
API_LOCAL_IP=localhost
API_LOCAL_PORT=8070

# OR for WiFi-connected devices (use your actual local IP)
API_LOCAL_IP=192.168.1.100
API_LOCAL_PORT=8070

# API URLs
API_STAGING_URL=https://app.dev.racefy.io/api
API_PRODUCTION_URL=https://racefy.io/api
```

**Recommended setup for development:**
1. Set `API_LOCAL_IP=localhost` in `.env`
2. Connect device via USB with USB debugging enabled
3. Run `npm run start:adb` (automatically sets up adb reverse)
4. Device can now access your local API without network issues

See `docs/LOCAL_DEV_NETWORK.md` for detailed network setup guide.

The Laravel API backend runs via Sail on port 8070.

## EAS Build & Deployment

The app uses [EAS Build](https://docs.expo.dev/build/introduction/) for creating Android/iOS builds.

### Prerequisites
```bash
npm install -g eas-cli
eas login
```

### Build Profiles

| Profile | Platform | Output | API URL | Command |
|---------|----------|--------|---------|---------|
| `staging` | Android | APK | `https://app.dev.racefy.io/api` | `eas build --platform android --profile staging` |
| `production` | Android | AAB | `https://racefy.io/api` | `eas build --platform android --profile production` |

### Build Commands
```bash
# Staging APK (for testing)
cd RacefyApp && eas build --platform android --profile staging

# Production AAB (for Google Play)
cd RacefyApp && eas build --platform android --profile production

# iOS builds (requires Apple Developer account)
cd RacefyApp && eas build --platform ios --profile staging
cd RacefyApp && eas build --platform ios --profile production
```

### Versioning (do NOT edit versions by hand)

Two separate things, handled two different ways:

| What | Where it lives | Who bumps it |
|---|---|---|
| `version` (e.g. `1.16.0`) — what users see in the store | `package.json`; `app.config.ts` imports it | you, via `npm run release:*` |
| `ios.buildNumber` / `android.versionCode` — upload counters | EAS servers (`eas.json` → `cli.appVersionSource: "remote"`) | EAS, automatically on every build |

`app.config.ts` deliberately has **no** `buildNumber` / `versionCode`: with a
remote version source they would be ignored, so leaving them there only misleads.
Build profiles `staging`, `production` and `production-apk` set
`autoIncrement: true`.

```bash
cd RacefyApp
npm run release:patch     # 1.17.0 → 1.17.1, commits and tags v1.17.1
npm run release:minor     # 1.17.0 → 1.18.0
npm run release:major     # 1.17.0 → 2.0.0
git push --follow-tags

npm run deploy            # menu: 'v' does the bump interactively, 's' seeds EAS counters,
                          # and the header shows the current version + both counters

eas build:version:get --platform all    # what EAS will use next
eas build:version:set --platform ios    # one-off, only when seeding or fixing a counter
```

**Why `release:*` is a script and not plain `npm version`:** `npm version` does
create the commit and the tag itself — but only when `package.json` sits at the
root of the git repository. Here it lives in `RacefyApp/` while `.git` is one
level up, so npm decides it is not in a repo, silently bumps the file and exits.
That left the version uncommitted and the repo without a single tag. Verified
both ways: package.json at the repo root → commit + tag; in a subdirectory →
changed file only. `scripts/release.sh` therefore does the git half explicitly.

One-off migration step (needed once per project, and once more if the counters
are ever reset): `eas build:version:set` for both platforms, with values higher
than whatever was last uploaded to the stores — Android was at `versionCode 22`.
`npm run deploy` → `s` walks through it.

Note for local Gradle builds (`docs/LOCAL_BUILD_SETUP.md`): `eas build:version:sync`
writes into a static `app.json`, which this project does not have. Those APKs never
reach a store, so their build number does not matter.

### EAS Secrets Setup

EAS secrets are secure environment variables that get injected into your builds. They are **not** committed to git and are managed through the EAS CLI.

#### Prerequisites
```bash
npm install -g eas-cli
eas login
```

#### Managing Secrets

**Note:** The `eas secret:*` commands are deprecated. Use `eas env:*` commands instead.

**Add a secret environment variable:**
```bash
eas env:create --name SECRET_NAME \
  --value "your_secret_value" \
  --scope project \
  --type string \
  --visibility secret \
  --environment production \
  --non-interactive

# For staging builds (uses 'preview' environment)
eas env:create --name SECRET_NAME \
  --value "your_secret_value" \
  --scope project \
  --type string \
  --visibility secret \
  --environment preview \
  --non-interactive
```

**List environment variables:**
```bash
eas env:list production --include-sensitive  # List production environment
eas env:list preview --include-sensitive     # List staging/preview environment
eas env:list development --include-sensitive # List development environment
```

**Delete an environment variable:**
```bash
eas env:delete --name SECRET_NAME --environment production
```

**Update a secret (use --force to overwrite):**
```bash
eas env:create --name SECRET_NAME \
  --value "new_value" \
  --scope project \
  --type string \
  --visibility secret \
  --environment production \
  --force \
  --non-interactive
```

#### Secret Scopes

- `--scope project` - Available to this project only (recommended for most cases)
- `--scope account` - Available to all projects in your Expo account

#### Required Secrets for Racefy

**Mapbox Download Token:**

This token is required for building the app because it authenticates with Mapbox servers to download the Maps SDK. Get your token from https://account.mapbox.com/access-tokens/ (must have `downloads:read` scope).

```bash
# Add to production environment
eas env:create --name RNMAPBOX_MAPS_DOWNLOAD_TOKEN \
  --value "sk.YOUR_MAPBOX_SECRET_TOKEN" \
  --scope project \
  --type string \
  --visibility secret \
  --environment production \
  --non-interactive

# Add to preview/staging environment
eas env:create --name RNMAPBOX_MAPS_DOWNLOAD_TOKEN \
  --value "sk.YOUR_MAPBOX_SECRET_TOKEN" \
  --scope project \
  --type string \
  --visibility secret \
  --environment preview \
  --non-interactive
```

#### How It Works

1. **During EAS builds**, secrets are automatically injected as environment variables
2. **Gradle reads them** via `System.getenv()` in `build.gradle` (NOT gradle.properties - Gradle doesn't interpolate env vars in properties files)
3. **Not visible in logs** - Secrets are automatically masked in build logs
4. **Token lookup order** in `android/build.gradle`:
   - First: `project.properties['MAPBOX_DOWNLOADS_TOKEN']` (from `~/.gradle/gradle.properties` — keep it out of there)
   - Second: `System.getenv('RNMAPBOX_MAPS_DOWNLOAD_TOKEN')` (EAS environment, or `.env` via `expo run:android`)

#### Important Notes

- ✅ Secrets are automatically injected as environment variables during builds
- ✅ No need to declare secrets in `eas.json` env section (they're auto-injected)
- ✅ Secrets are masked in build logs for security
- ✅ **CRITICAL:** Build profiles must specify `environment` field to link to EAS environments (e.g., `"environment": "preview"`)
- ❌ Don't commit secrets to git (use `.env` for local dev only, keep it in `.gitignore`)
- ❌ Don't use empty strings in `eas.json` env section - EAS validation will fail

#### Environment Mapping

Build profiles need to specify which EAS environment to use:

```json
{
  "build": {
    "staging": {
      "environment": "preview",  // Maps to 'preview' EAS environment
      // ... other config
    },
    "production": {
      "environment": "production",  // Maps to 'production' EAS environment
      // ... other config
    }
  }
}
```

Without the `environment` field, environment variables won't be injected into the build!

#### Security Best Practices

- Store production secrets with `--scope project` to limit access
- Never share secrets in plain text or commit them to version control
- Rotate secrets periodically, especially if they may have been exposed
- Use separate tokens for development, staging, and production when possible

### How Environment Selection Works

1. `eas.json` defines build profiles with `APP_ENV` variable (`staging` or `production`)
2. `app.config.ts` reads `APP_ENV` and selects the appropriate API URL
3. `config/api.ts` uses `extra.apiUrl` from the config for production/staging builds

**Note:** Local `.env` file is NOT used during EAS cloud builds. The API URLs are set
explicitly in each `eas.json` profile's `env` (`API_PRODUCTION_URL` / `API_STAGING_URL`),
with the same values hardcoded as fallbacks in `app.config.ts`. Change them in `eas.json`,
not via EAS secrets — profile `env` takes precedence over server variables.

### Expo Dashboard
- Project: https://expo.dev/accounts/sebastiantarka/projects/RacefyApp
- Builds: https://expo.dev/accounts/sebastiantarka/projects/RacefyApp/builds

### Local Android Build

For local builds without EAS cloud, see `docs/LOCAL_BUILD_SETUP.md` for full setup guide.

**Quick start (if Android SDK already installed):**
```bash
cd RacefyApp

# Generate native project
npx expo prebuild --platform android --clean

# Build release APK (skipping lint for faster builds)
JAVA_HOME=$HOME/android-studio/jbr \
ANDROID_HOME=$HOME/Android/Sdk \
./android/gradlew app:assembleRelease -x lint -x lintRelease -x lintVitalRelease

# Install on connected device
adb install android/app/build/outputs/apk/release/app-release.apk
```

**Requirements:**
- Android Studio with SDK (or standalone SDK)
- `JAVA_HOME` and `ANDROID_HOME` environment variables
- Mapbox secret token (`downloads:read` scope) in `RacefyApp/.env` as `RNMAPBOX_MAPS_DOWNLOAD_TOKEN`.
  Do not put it in `~/.gradle/gradle.properties`: `MAPBOX_DOWNLOADS_TOKEN` there wins over `.env`,
  and a wrong value fails the build with 401

## Test Credentials
```
Email: test@racefy.test / Password: password
Email: demo@racefy.test / Password: password
```

## API Documentation

For API endpoint details, request/response formats, and implementation examples, refer to the `docs/api/` directory:

- `docs/api/API_SPEC.md` - Full API specification with endpoints, types, and examples
- `docs/api/README.md` - API overview and quick reference
- `docs/api/CHANGELOG.md` - API version changes and updates

Use these docs when implementing new features that interact with the Laravel backend.

## Development Guidelines

When implementing new features:

1. **New Screens**: Use `ScreenHeader` component, `SafeAreaView` with `edges={['top']}`, and theme colors
2. **New Components**: Export from `components/index.ts`, use theme tokens for spacing/colors
3. **New Translations**: Add keys to both `en.json` and `pl.json`
4. **API Integration**: Add methods to the matching mixin in `services/api/`, types to the matching file in `types/api/`. Always use `this.request()` - it handles both JSON and FormData automatically. Never use `fetch()` directly.
5. **Forms**: Use existing `Input`, `Button` components with validation patterns from existing screens
6. **Lists**: Use `FlatList` with card components, ensure consistent spacing with `listContent` style
7. **UI Patterns**: When adding new reusable UI patterns or components, update `RacefyApp/docs/UI_PATTERNS.md` with usage examples
