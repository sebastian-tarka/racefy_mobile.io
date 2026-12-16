import { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useRefreshOn } from '../services/refreshEvents';

/** Refetch when the screen regains focus and when `topic` is emitted. */
export function useRefetchOnFocus(
  refetch: () => Promise<void>,
  enabled: boolean,
  topic: Parameters<typeof useRefreshOn>[0],
): void {
  const onRefresh = useCallback(() => {
    if (enabled) void refetch();
  }, [enabled, refetch]);
  useFocusEffect(onRefresh);
  useRefreshOn(topic, onRefresh);
}
