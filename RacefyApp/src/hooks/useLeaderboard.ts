import { api } from '../services/api';
import { useFetch } from './useFetch';
import type { LeaderboardEntry, LeaderboardPeriod } from '../types/api';

type LeaderboardType = 'global' | 'following';

interface UseLeaderboardOptions {
  type: LeaderboardType;
  period?: LeaderboardPeriod;
  limit?: number;
  autoLoad?: boolean;
}

interface UseLeaderboardResult {
  entries: LeaderboardEntry[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useLeaderboard({
  type,
  period = 'all_time',
  limit = 50,
  autoLoad = true,
}: UseLeaderboardOptions): UseLeaderboardResult {
  const { data, isLoading, error, refetch } = useFetch<LeaderboardEntry[]>(
    () =>
      (type === 'global'
        ? api.getGlobalLeaderboard(period, limit)
        : api.getFollowingLeaderboard(period, limit)
      ).then((res) => res.leaderboard),
    {
      enabled: autoLoad,
      deps: [type, period, limit],
      errorMessage: 'Failed to load leaderboard',
    },
  );

  return {
    entries: data ?? [],
    isLoading,
    error,
    refetch,
  };
}

// Hook for event-specific leaderboard
