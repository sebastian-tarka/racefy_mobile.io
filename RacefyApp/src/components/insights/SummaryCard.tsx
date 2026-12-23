import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { InsightCard } from './InsightCard';
import { useSportTypes } from '../../hooks/useSportTypes';
import { useTheme } from '../../hooks/useTheme';
import { useUnits } from '../../hooks/useUnits';
import { spacing, fontSize, fontWeight, borderRadius } from '../../theme';
import type { ActivitySummary } from '../../types/insights';
import { formatCompactNumber } from '../../utils/formatters';
import { Text } from '../ui/Text';

interface SummaryCardProps {
  data: ActivitySummary;
}

function StatBox({
  label,
  value,
  icon,
  colors,
  isDark,
}: {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  colors: ReturnType<typeof useTheme>['colors'];
  isDark: boolean;
}) {
  return (
    <View
      style={[
        styles.statBox,
        { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)' },
      ]}
    >
      <Ionicons name={icon} size={18} color={colors.primary} style={styles.statIcon} />
      <Text style={[styles.statValue, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

export function SummaryCard({ data }: SummaryCardProps) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { getDistanceValueFromKm, getDistanceUnit, formatDistanceFromKm } = useUnits();
  const { getSportById } = useSportTypes();

  const formatDistance = (km: number) => {
    const value = getDistanceValueFromKm(km);
    return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value.toFixed(1);
  };
  const formatDuration = (hours: number) => hours.toFixed(1);
  const formatElevation = (m: number) => formatCompactNumber(m >= 1000 ? m : Math.round(m));

  return (
    <InsightCard title={t('insights.summary.title')} icon="stats-chart">
      <View style={styles.statsGrid}>
        <StatBox
          label={t('insights.summary.activities')}
          value={data.total_count.toString()}
          icon="fitness-outline"
          colors={colors}
          isDark={isDark}
        />
        <StatBox
          label={t('insights.summary.distance')}
          value={`${formatDistance(data.total_distance_km)} ${getDistanceUnit()}`}
          icon="navigate-outline"
          colors={colors}
          isDark={isDark}
        />
        <StatBox
          label={t('insights.summary.duration')}
          value={`${formatDuration(data.total_duration_hours)} h`}
          icon="time-outline"
          colors={colors}
          isDark={isDark}
        />
        <StatBox
          label={t('insights.summary.elevation')}
          value={`${formatElevation(data.total_elevation_m)} m`}
          icon="trending-up-outline"
          colors={colors}
          isDark={isDark}
        />
        <StatBox
          label={t('insights.summary.calories')}
          value={`${formatCompactNumber(data.total_calories)} kcal`}
          icon="flame-outline"
          colors={colors}
          isDark={isDark}
        />
      </View>

      {data.by_sport_type && Object.keys(data.by_sport_type).length > 0 && (
        <View style={styles.sportsList}>
          <Text style={[styles.sportsTitle, { color: colors.textSecondary }]}>
            {t('insights.summary.bySport')}
          </Text>
          {Object.entries(data.by_sport_type).map(([sport, stats]) => (
            <View key={sport} style={[styles.sportRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.sportName, { color: colors.textPrimary }]}>
                {/* The key is the English name; the id finds the translated one. */}
                {(stats.sport_type_id != null && getSportById(stats.sport_type_id)?.name) || sport}
              </Text>
              <View style={styles.sportStats}>
                <Text style={[styles.sportStat, { color: colors.textSecondary }]}>
                  {stats.count}x
                </Text>
                <Text style={[styles.sportStat, { color: colors.textSecondary }]}>
                  {formatDistanceFromKm(stats.total_distance_km)}
                </Text>
                <Text style={[styles.sportStat, { color: colors.textSecondary }]}>
                  {stats.total_duration_hours.toFixed(1)} h
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </InsightCard>
  );
}

const styles = StyleSheet.create({
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statBox: {
    flex: 1,
    minWidth: '45%',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  statIcon: {
    marginBottom: spacing.xs,
  },
  statValue: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  statLabel: {
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  sportsList: {
    marginTop: spacing.sm,
  },
  sportsTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.sm,
  },
  sportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sportName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  sportStats: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  sportStat: {
    fontSize: fontSize.sm,
  },
});
