import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import { api } from '../services/api';
import { logger } from '../services/logger';
import type { SportType } from '../types/api';
import type { Ionicons } from '@expo/vector-icons';
import { convertApiGpsProfile, getGpsProfileBySlug, type GpsProfile } from '../config/gpsProfiles';
import { getErrorMessage } from '../utils/errors';

// Map sport slugs/names to Ionicon names (lowercase keys for case-insensitive matching)
const SPORT_ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  // Running variants
  running: 'walk-outline',
  run: 'walk-outline',
  'trail-running': 'walk-outline',

  // Cycling variants
  cycling: 'bicycle-outline',
  bike: 'bicycle-outline',
  biking: 'bicycle-outline',
  'mountain-biking': 'bicycle-outline',
  'road-cycling': 'bicycle-outline',

  // Swimming
  swimming: 'water-outline',
  swim: 'water-outline',

  // Multi-sport
  triathlon: 'medal-outline',

  // Hiking/Walking
  hiking: 'trail-sign-outline',
  hike: 'trail-sign-outline',
  walking: 'walk-outline',
  walk: 'walk-outline',

  // Winter sports
  skiing: 'snow-outline',
  ski: 'snow-outline',
  'cross-country-skiing': 'snow-outline',
  snowboarding: 'snow-outline',
  skating: 'fitness-outline',

  // Gym/Fitness
  gym: 'barbell-outline',
  fitness: 'barbell-outline',
  workout: 'barbell-outline',
  yoga: 'body-outline',

  // Ball sports
  tennis: 'tennisball-outline',
  football: 'football-outline',
  soccer: 'football-outline',
  basketball: 'basketball-outline',

  // Default
  other: 'fitness-outline',
};

// Default icon for unknown sports
const DEFAULT_SPORT_ICON: keyof typeof Ionicons.glyphMap = 'fitness-outline';

// Fallback sport definitions (without names - names come from translations)
// These are used when API is unavailable - IDs should match API IDs
const FALLBACK_SPORT_DEFINITIONS: {
  id: number;
  slug: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 1, slug: 'running', icon: 'walk-outline' },
  { id: 2, slug: 'cycling', icon: 'bicycle-outline' },
  { id: 3, slug: 'swimming', icon: 'water-outline' },
  { id: 4, slug: 'gym', icon: 'barbell-outline' },
  { id: 5, slug: 'yoga', icon: 'body-outline' },
  { id: 6, slug: 'hiking', icon: 'trail-sign-outline' },
  { id: 7, slug: 'walking', icon: 'walk-outline' },
  { id: 8, slug: 'tennis', icon: 'tennisball-outline' },
  { id: 9, slug: 'football', icon: 'football-outline' },
  { id: 10, slug: 'basketball', icon: 'basketball-outline' },
  { id: 99, slug: 'other', icon: 'fitness-outline' },
];

// Function to get fallback sports with translated names
function getFallbackSports(t: (key: string) => string): SportTypeWithIcon[] {
  return FALLBACK_SPORT_DEFINITIONS.map((sport) => ({
    ...sport,
    name: t(`sports.${sport.slug}`),
    is_active: true,
  }));
}

export interface SportTypeWithIcon extends SportType {
  icon: keyof typeof Ionicons.glyphMap;
}

interface UseSportTypesResult {
  sportTypes: SportTypeWithIcon[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  getSportById: (id: number) => SportTypeWithIcon | undefined;
  getSportBySlug: (slug: string) => SportTypeWithIcon | undefined;
  /**
   * Translated name by id, only from the server catalogue: the offline fallback
   * list numbers sports differently (its 3 is swimming, the server's is walking).
   */
  getSportName: (id: number | null | undefined) => string | undefined;
  getGpsProfileForSport: (slugOrId: string | number) => GpsProfile;
}

// Cache for sport types to avoid refetching
let cachedSportTypes: SportTypeWithIcon[] | null = null;
let cacheTimestamp: number = 0;
let cachedLanguage: string | null = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Function to invalidate cache (called when language changes)
function invalidateSportTypesCache() {
  cachedSportTypes = null;
  cacheTimestamp = 0;
  cachedLanguage = null;
  logger.info('general', 'Sport types cache invalidated');
}

export function useSportTypes(): UseSportTypesResult {
  const { t, i18n: i18nInstance } = useTranslation();
  const currentLanguage = i18nInstance.language;

  // Get translated fallback sports (memoized to prevent re-render loops)
  const translatedFallbackSports = useMemo(() => getFallbackSports(t), [t]);

  const [sportTypes, setSportTypes] = useState<SportTypeWithIcon[]>(
    () => cachedSportTypes || translatedFallbackSports,
  );
  const [isLoading, setIsLoading] = useState(!cachedSportTypes);
  const [error, setError] = useState<string | null>(null);

  // Track if this is the first render
  const isFirstRender = useRef(true);
  const previousLanguage = useRef(currentLanguage);
  const isFetchingRef = useRef(false);

  const fetchSportTypes = useCallback(
    async (force = false) => {
      const lang = i18n.language || 'en';

      // Prevent concurrent fetches
      if (isFetchingRef.current && !force) {
        logger.debug('general', 'Fetch already in progress, skipping');
        return;
      }

      // Use cache if valid, not forcing refresh, and language hasn't changed
      if (
        !force &&
        cachedSportTypes &&
        cachedLanguage === lang &&
        Date.now() - cacheTimestamp < CACHE_DURATION
      ) {
        // Cache is valid - don't fetch, don't log (hook is called by multiple components)
        setIsLoading(false);
        return;
      }

      isFetchingRef.current = true;

      logger.info('general', 'Fetching sport types from API', { language: lang });
      setIsLoading(true);
      setError(null);

      try {
        const apiSports = await api.getSportTypes();

        // Add icons to sports based on slug or API icon field
        const sportsWithIcons: SportTypeWithIcon[] = apiSports
          .filter((sport) => sport.is_active)
          .map((sport) => ({
            ...sport,
            icon: getIconForSport(sport),
          }));

        // Update cache with language tag
        cachedSportTypes = sportsWithIcons;
        cacheTimestamp = Date.now();
        cachedLanguage = lang;

        // Log GPS profiles for each sport
        const sportsWithGps = apiSports.filter((s) => s.gps_profile);
        const sportsWithoutGps = apiSports.filter((s) => !s.gps_profile);

        logger.info('gps', 'Sport types loaded with GPS profiles', {
          totalSports: apiSports.length,
          withGpsProfiles: sportsWithGps.length,
          withoutGpsProfiles: sportsWithoutGps.length,
        });

        // Log each sport's GPS profile details
        sportsWithGps.forEach((sport) => {
          logger.debug('gps', `GPS profile for ${sport.slug}`, {
            sportId: sport.id,
            slug: sport.slug,
            enabled: sport.gps_profile?.enabled,
            maxRealisticSpeed: sport.gps_profile?.max_realistic_speed,
            minDistanceThreshold: sport.gps_profile?.min_distance_threshold,
            accuracyThreshold: sport.gps_profile?.accuracy_threshold,
            timeInterval: sport.gps_profile?.time_interval,
          });
        });

        // Log sports without GPS profiles (will use fallback)
        if (sportsWithoutGps.length > 0) {
          logger.debug('gps', 'Sports without GPS profiles (will use fallback)', {
            sports: sportsWithoutGps.map((s) => ({ id: s.id, slug: s.slug })),
          });
        }

        logger.info('general', 'Sport types loaded', {
          count: sportsWithIcons.length,
          withGpsProfiles: sportsWithGps.length,
          language: lang,
        });

        setSportTypes(sportsWithIcons);
      } catch (err) {
        logger.error('general', 'Failed to fetch sport types', { error: getErrorMessage(err) });
        setError(getErrorMessage(err) || 'Failed to load sports');
        // Use translated fallback sports on error (get fresh copy each time)
        setSportTypes(getFallbackSports(t));
      } finally {
        setIsLoading(false);
        isFetchingRef.current = false;
      }
    },
    [t],
  ); // Only depend on 't'

  // Initial fetch (only on mount)
  useEffect(() => {
    fetchSportTypes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - only run on mount

  // Refetch when language changes (only on language change, not on every render)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      previousLanguage.current = currentLanguage;
      return;
    }

    if (previousLanguage.current !== currentLanguage) {
      logger.info('general', 'Language changed, refetching sport types', {
        from: previousLanguage.current,
        to: currentLanguage,
      });
      previousLanguage.current = currentLanguage;

      // Invalidate cache and refetch with new language
      invalidateSportTypesCache();
      fetchSportTypes(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLanguage]); // Only depend on language, call fetchSportTypes directly

  const getSportById = useCallback(
    (id: number): SportTypeWithIcon | undefined => {
      return sportTypes.find((sport) => sport.id === id);
    },
    [sportTypes],
  );

  // Read from the cache, which only ever holds the server's answer. Each hook
  // instance fetches for itself, so comparing it with `sportTypes` is no test.
  const getSportName = (id: number | null | undefined): string | undefined =>
    cachedSportTypes?.find((sport) => sport.id === id)?.name;

  const getSportBySlug = useCallback(
    (slug: string): SportTypeWithIcon | undefined => {
      return sportTypes.find((sport) => sport.slug === slug);
    },
    [sportTypes],
  );

  const refetch = useCallback(async () => {
    await fetchSportTypes(true);
  }, [fetchSportTypes]);

  /**
   * Get GPS profile for a sport from API data or fallback to default profile
   * Priority: 1) API gps_profile, 2) Hardcoded profile by slug, 3) DEFAULT_GPS_PROFILE
   * @param slugOrId - Sport slug (string) or sport ID (number)
   * @returns GPS profile with camelCase properties
   */
  const getGpsProfileForSport = useCallback(
    (slugOrId: string | number): GpsProfile => {
      let sport: SportTypeWithIcon | undefined;

      // Find sport by slug or ID
      if (typeof slugOrId === 'string') {
        sport = sportTypes.find((s) => s.slug === slugOrId);
      } else {
        sport = sportTypes.find((s) => s.id === slugOrId);
      }

      // If sport found and has GPS profile from API, use it (preferred)
      if (sport?.gps_profile) {
        logger.debug('gps', 'Using API GPS profile', {
          sportId: sport.id,
          slug: sport.slug,
          maxRealisticSpeed: sport.gps_profile.max_realistic_speed,
        });
        return convertApiGpsProfile(sport.gps_profile);
      }

      // If sport found but no API profile, try hardcoded profile by slug
      if (sport?.slug) {
        const fallbackProfile = getGpsProfileBySlug(sport.slug);
        logger.debug('gps', 'Using hardcoded GPS profile for slug', {
          sportId: sport.id,
          slug: sport.slug,
          maxRealisticSpeed: fallbackProfile.maxRealisticSpeed,
        });
        return fallbackProfile;
      }

      // Sport not found - use default profile
      // This can happen if sport types not loaded yet or unknown sport ID
      logger.warn('gps', 'Sport not found, using default GPS profile', {
        slugOrId,
        sportTypesLoaded: sportTypes.length,
      });
      return getGpsProfileBySlug('other');
    },
    [sportTypes],
  );

  return {
    sportTypes,
    isLoading,
    error,
    refetch,
    getSportById,
    getSportBySlug,
    getSportName,
    getGpsProfileForSport,
  };
}

/**
 * Get icon for a sport based on slug, name, or API icon field
 */
function getIconForSport(sport: SportType): keyof typeof Ionicons.glyphMap {
  // First try to use icon from API if it's a valid Ionicon name
  if (sport.icon && isValidIonicon(sport.icon)) {
    return sport.icon as keyof typeof Ionicons.glyphMap;
  }

  // Try slug-based mapping (case-insensitive)
  const slugLower = sport.slug?.toLowerCase();
  if (slugLower && SPORT_ICON_MAP[slugLower]) {
    return SPORT_ICON_MAP[slugLower];
  }

  // Try name-based mapping (case-insensitive)
  const nameLower = sport.name?.toLowerCase();
  if (nameLower && SPORT_ICON_MAP[nameLower]) {
    return SPORT_ICON_MAP[nameLower];
  }

  // Try partial match on name (e.g., "Road Running" matches "running")
  if (nameLower) {
    for (const [key, icon] of Object.entries(SPORT_ICON_MAP)) {
      if (nameLower.includes(key) || key.includes(nameLower)) {
        return icon;
      }
    }
  }

  logger.debug(
    'general',
    `No icon found for sport: slug="${sport.slug}", name="${sport.name}" - using default`,
  );
  return DEFAULT_SPORT_ICON;
}

/**
 * Check if a string is a valid Ionicon name
 */
function isValidIonicon(iconName: string): boolean {
  // Common Ionicon patterns
  return iconName.endsWith('-outline') || iconName.endsWith('-sharp') || !iconName.includes('-');
}
