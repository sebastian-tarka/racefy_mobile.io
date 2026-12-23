import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { logger } from '../services/logger';
import type { SportTypeWithIcon } from './useSportTypes';

export function useDefaultSport(
  sportTypes: SportTypeWithIcon[],
  isAuthenticated: boolean,
  sportsLoading: boolean,
): [SportTypeWithIcon | null, React.Dispatch<React.SetStateAction<SportTypeWithIcon | null>>] {
  const [selectedSport, setSelectedSport] = useState<SportTypeWithIcon | null>(null);

  useEffect(() => {
    if (sportTypes.length === 0 || selectedSport || sportsLoading) return;
    (async () => {
      if (isAuthenticated) {
        try {
          const preferences = await api.getPreferences();
          const favoriteSportId = preferences.activity_defaults.favorite_sport_id;
          if (favoriteSportId) {
            const favoriteSport = sportTypes.find((s) => s.id === favoriteSportId);
            if (favoriteSport) {
              // A sport chosen while this request was out (today's plan, an event) stays.
              setSelectedSport((current) => current ?? favoriteSport);
              return;
            }
          }
        } catch (error) {
          logger.debug('activity', 'Failed to load favorite sport preference, using fallback', {
            error,
          });
        }
      }
      setSelectedSport((current) => current ?? sportTypes[0]);
    })();
  }, [sportTypes, selectedSport, sportsLoading, isAuthenticated]);

  // The list is refetched after a language change; the chosen sport would keep its old name.
  useEffect(() => {
    setSelectedSport((current) => {
      const fresh = current && sportTypes.find((s) => s.id === current.id);
      return fresh ?? current;
    });
  }, [sportTypes]);

  return [selectedSport, setSelectedSport];
}
