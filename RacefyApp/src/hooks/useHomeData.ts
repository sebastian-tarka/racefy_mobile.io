import { useEffect, useState, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';
import type { HomeData, CommentaryLanguage, HomeVersion } from '../types/api';
import { logger } from '../services/logger';
import { getErrorMessage } from '../utils/errors';

const HOME_DATA_CACHE_KEY = '@racefy_home_data';
const AUTO_REFRESH_INTERVAL = 30000; // 30 seconds

interface UseHomeDataOptions {
  language?: CommentaryLanguage;
  perPage?: number;
  includeActivities?: boolean;
  includeUpcoming?: boolean;
  enableAutoRefresh?: boolean;
}

export function useHomeData(options: UseHomeDataOptions = {}) {
  const {
    language = 'en',
    perPage = 15,
    includeActivities = true,
    includeUpcoming = false,
    enableAutoRefresh = true,
  } = options;

  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load cached data on mount
  useEffect(() => {
    const loadCachedData = async () => {
      try {
        const cachedData = await AsyncStorage.getItem(HOME_DATA_CACHE_KEY);
        if (cachedData) {
          const parsed = JSON.parse(cachedData);
          setData(parsed);
          logger.debug('home', 'Loaded cached home data', {
            cached_at: parsed.meta?.cached_at,
          });
        }
      } catch (err) {
        logger.warn('home', 'Failed to load cached home data', { error: err });
      }
    };

    loadCachedData();
  }, []);

  const fetchHome = useCallback(async () => {
    try {
      logger.debug('home', 'Fetching home data', {
        language,
        perPage,
        includeActivities,
        includeUpcoming,
      });

      const result = await api.getHome({
        language,
        per_page: perPage,
        include_activities: includeActivities,
        include_upcoming: includeUpcoming,
      });

      setData(result);
      setError(null);

      // Persist to AsyncStorage for offline support
      try {
        await AsyncStorage.setItem(HOME_DATA_CACHE_KEY, JSON.stringify(result));
        logger.debug('home', 'Cached home data', {
          cache_key: result.meta?.cache_key,
        });
      } catch (cacheError) {
        logger.warn('home', 'Failed to cache home data', { error: cacheError });
      }
    } catch (err) {
      const errorMessage = getErrorMessage(err) || 'Failed to load feed';
      setError(errorMessage);
      logger.error('home', 'Failed to fetch home data', { error: err });
    } finally {
      setLoading(false);
    }
  }, [language, perPage, includeActivities, includeUpcoming]);

  // Initial load
  useEffect(() => {
    fetchHome();
  }, [fetchHome]);

  // Auto-refresh for live events (30s interval)
  useEffect(() => {
    if (!enableAutoRefresh) return;
    if (!data?.live_events?.length) return; // No polling if no live events

    logger.debug('home', 'Setting up auto-refresh', {
      interval: AUTO_REFRESH_INTERVAL,
      liveEventsCount: data.live_events.length,
    });

    const interval = setInterval(() => {
      // The resume listener below refetches, so nothing is lost by sitting out the background.
      if (AppState.currentState === 'background') return;
      logger.debug('home', 'Auto-refreshing home data (30s interval)');
      fetchHome();
    }, AUTO_REFRESH_INTERVAL);

    return () => {
      logger.debug('home', 'Clearing auto-refresh interval');
      clearInterval(interval);
    };
  }, [enableAutoRefresh, data?.live_events?.length, fetchHome]);

  // Handle AppState changes (pause polling in background)
  useEffect(() => {
    const prevAppState = { current: AppState.currentState };

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (prevAppState.current !== 'active' && nextAppState === 'active') {
        logger.debug('home', 'App became active, refreshing home data');
        fetchHome(); // Refresh when app returns to foreground
      }
      prevAppState.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [fetchHome]);

  // Default to 'legacy' for backwards compatibility if API doesn't return home_version
  const homeVersion: HomeVersion = data?.home_version || 'legacy';

  return {
    data,
    loading,
    error,
    refetch: fetchHome,
    // Home version from API (controls which home screen to render)
    homeVersion,
    // Helpers
    liveEvents: data?.live_events || [],
    upcomingEvents: data?.upcoming_events || [],
    recentActivities: data?.recent_activities || [],
    hasLiveEvents: (data?.live_events?.length || 0) > 0,
    meta: data?.meta,
  };
}
