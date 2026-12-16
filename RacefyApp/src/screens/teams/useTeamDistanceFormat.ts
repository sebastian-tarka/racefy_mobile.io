import { useCallback } from 'react';
import { useUnits } from '../../hooks/useUnits';

/** Team totals: short form below 1 km, whole grouped units above. */
export function useTeamDistanceFormat() {
  const { formatDistanceShort, getDistanceValue, getDistanceUnit } = useUnits();

  return useCallback(
    (meters: number) => {
      if (meters < 1000) return formatDistanceShort(meters);
      const value = getDistanceValue(meters).toLocaleString(undefined, {
        maximumFractionDigits: 0,
      });
      return `${value} ${getDistanceUnit()}`;
    },
    [formatDistanceShort, getDistanceValue, getDistanceUnit],
  );
}
