import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card';
import { useTheme } from '../../hooks/useTheme';
import { useUnits } from '../../hooks/useUnits';
import { useFeatureFlags } from '../../hooks/useFeatureFlags';
import { fontSize, spacing } from '../../theme';
import { formatCutoff, rankingModeLabel } from './eventFormat';
import type { Event } from '../../types/api';
import { formatDate, getAppLocale } from '../../utils/dateFormat';
import { eventLocalTimeLine, getDeviceTimeZone } from '../../utils/timezone';
import { Text } from '../ui/Text';

interface InfoCell {
  label: string;
  value: string;
  unit?: string;
}

/** 2-column key/value grid: date, start, distance, ascent, entry, level, cut-off, ranking. */
export function EventInfoGrid({ event }: { event: Event }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { formatDistanceShort, formatElevation } = useUnits();
  const { event_entry_fee: entryFeeEnabled } = useFeatureFlags();

  const cells = useMemo<InfoCell[]>(() => {
    const start = new Date(event.starts_at);
    const list: InfoCell[] = [
      { label: t('eventInfo.date', 'Date'), value: formatDate(start, 'PP') },
      { label: t('eventInfo.start', 'Start'), value: formatDate(start, 'p') },
    ];

    const distanceMeters = event.distance ?? event.route?.distance ?? null;
    if (distanceMeters != null) {
      list.push({
        label: t('eventInfo.distance', 'Distance'),
        value: formatDistanceShort(distanceMeters),
      });
    }

    const ascent = event.target_elevation ?? event.route?.elevation_gain ?? null;
    if (ascent != null && ascent > 0) {
      list.push({ label: t('eventInfo.ascent', 'Ascent'), value: formatElevation(ascent) });
    }

    if (entryFeeEnabled && event.entry_fee != null) {
      list.push({
        label: t('eventInfo.entry', 'Entry'),
        value: event.entry_fee === 0 ? t('eventDetail.free', 'Free') : `$${event.entry_fee}`,
      });
    }

    list.push({ label: t('eventInfo.level', 'Level'), value: t(`difficulty.${event.difficulty}`) });

    const cutoff = formatCutoff(event.time_limit);
    if (cutoff) {
      list.push({ label: t('eventInfo.cutoff', 'Cut-off'), value: cutoff });
    }

    const ranking = rankingModeLabel(event.ranking_mode, t);
    if (ranking) {
      list.push({ label: t('eventInfo.ranking', 'Ranking'), value: ranking });
    }

    return list;
  }, [event, t, formatDistanceShort, formatElevation, entryFeeEnabled]);

  // The grid shows the device's time; when the event's own clock reads differently, say so
  const localTime = useMemo(
    () =>
      eventLocalTimeLine(
        new Date(event.starts_at),
        event.timezone,
        getDeviceTimeZone(),
        getAppLocale(),
      ),
    [event.starts_at, event.timezone],
  );

  return (
    <Card style={styles.card} noPadding>
      <View style={styles.grid}>
        {cells.map((cell, index) => {
          const isLeft = index % 2 === 0;
          return (
            <View
              key={cell.label}
              style={[
                styles.cell,
                {
                  borderTopColor: colors.border,
                  borderLeftColor: colors.border,
                  borderTopWidth: index > 1 ? StyleSheet.hairlineWidth : 0,
                  borderLeftWidth: isLeft ? 0 : StyleSheet.hairlineWidth,
                },
              ]}
            >
              <Text style={[styles.label, { color: colors.textMuted }]}>
                {cell.label.toUpperCase()}
              </Text>
              {/* A long single word ("Średniozaawansowany") shrinks instead of splitting. */}
              <Text
                style={[styles.value, { color: colors.textPrimary }]}
                numberOfLines={cell.value.includes(' ') ? 2 : 1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {cell.value}
              </Text>
            </View>
          );
        })}
      </View>
      {localTime && (
        <Text
          style={[styles.localTime, { color: colors.textSecondary, borderTopColor: colors.border }]}
          testID="event-local-time"
        >
          {t('eventInfo.localTime', { time: localTime.time, city: localTime.city })}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '50%',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  label: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  value: {
    fontSize: fontSize.lg,
    fontWeight: '700',
  },
  localTime: {
    fontSize: fontSize.sm,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.lg,
    borderTopWidth: 1,
  },
});
