import { api } from '../services/api';
import { useFetch } from './useFetch';
import { useRefetchOnFocus } from './useRefetchOnFocus';
import type { FriendsTodayResponse } from '../types/api';

/** "Friends today" on Home (GET /home/friends-today). Re-checked on focus. */
export function useFriendsToday(enabled = true, limit = 3) {
  const result = useFetch<FriendsTodayResponse>(() => api.getFriendsToday(limit), {
    enabled,
    deps: [limit],
    logCategory: 'api',
  });
  const { refetch } = result;
  useRefetchOnFocus(refetch, enabled, 'feed');
  return {
    rows: result.data?.data ?? [],
    friendsCount: result.data?.meta.friends_count ?? 0,
    refetch,
  };
}
