import { useState, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import { usePermissions } from './usePermissions';
import { logger } from '../services/logger';
import { getErrorMessage } from '../utils/errors';

interface PreviewLocationResult {
  previewLocation: { lat: number; lng: number } | null;
  fetchingPreviewLocation: boolean;
}

/**
 * Fetches and caches the user's current location for map preview (before tracking starts).
 * Clears the cached location when tracking or pausing begins.
 *
 * `enabled` is whatever the caller considers "a map is on screen". The pre-start
 * screen is map-first, so it asks for a preview regardless of the stats/map view
 * mode that only recording and paused still use.
 */
export function usePreviewLocation(
  enabled: boolean,
  isTracking: boolean,
  isPaused: boolean,
  currentPosition: { lat: number; lng: number } | null,
): PreviewLocationResult {
  const [previewLocation, setPreviewLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [fetchingPreviewLocation, setFetchingPreviewLocation] = useState(false);
  const { requestActivityTrackingPermissions } = usePermissions();

  // One attempt per idle map. Without this a refusal re-ran the effect (through
  // `fetchingPreviewLocation`) and reopened the system prompt without end.
  const attemptedRef = useRef(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!enabled || isTracking || isPaused) attemptedRef.current = false;
  }, [enabled, isTracking, isPaused]);

  // Granted in system settings in the meantime? Checking never prompts.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (state) => {
      if (state !== 'active' || !attemptedRef.current) return;
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') return;
      attemptedRef.current = false;
      setRetry((n) => n + 1);
    });
    return () => subscription.remove();
  }, []);

  // Fetch preview location BEFORE showing map view (to avoid zoom effect)
  useEffect(() => {
    const fetchPreviewLocation = async () => {
      if (
        enabled &&
        !isTracking &&
        !isPaused &&
        !currentPosition &&
        !previewLocation &&
        !fetchingPreviewLocation &&
        !attemptedRef.current
      ) {
        attemptedRef.current = true;
        setFetchingPreviewLocation(true);
        logger.debug('activity', 'Pre-fetching location before showing map');

        try {
          const hasPermissions = await requestActivityTrackingPermissions();
          if (!hasPermissions) {
            logger.warn('activity', 'Location permissions denied for map preview');
            setFetchingPreviewLocation(false);
            return;
          }

          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });

          setPreviewLocation({
            lat: location.coords.latitude,
            lng: location.coords.longitude,
          });

          logger.info('activity', 'Preview location cached for map view', {
            lat: location.coords.latitude,
            lng: location.coords.longitude,
          });
        } catch (error) {
          logger.error('activity', 'Failed to fetch preview location', {
            error: getErrorMessage(error),
          });
        } finally {
          setFetchingPreviewLocation(false);
        }
      }
    };

    fetchPreviewLocation();
  }, [
    enabled,
    isTracking,
    isPaused,
    currentPosition,
    previewLocation,
    fetchingPreviewLocation,
    requestActivityTrackingPermissions,
    retry,
  ]);

  // Clear preview location when starting to track
  useEffect(() => {
    if (isTracking || isPaused) {
      setPreviewLocation(null);
    }
  }, [isTracking, isPaused]);

  return { previewLocation, fetchingPreviewLocation };
}
