import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../hooks/useTheme';
import { borderRadius, spacing } from '../../theme';
import type { StrengthSessionSummary } from '../../types/api';
import { StrengthSetMosaic } from './StrengthSetMosaic';
import { StrengthVolumePanel } from './StrengthVolumePanel';
import { hasStrengthSession } from './strengthSession';
import { useStrengthFormat } from './useStrengthFormat';

/**
 * What a strength workout shows on a feed card where a run shows its map: the
 * set mosaic, and under it the volume with records. Tapping it opens the
 * activity, like tapping the map does.
 */
export function StrengthFeedPanel({
  session,
  onPress,
  inCard = false,
}: {
  session: StrengthSessionSummary | null | undefined;
  onPress?: () => void;
  /**
   * Inside a feed card: no frame of its own (the card is the frame), and
   * skipped exercises are only counted.
   */
  inCard?: boolean;
}) {
  const { t } = useTranslation();
  const fmt = useStrengthFormat();
  const { colors } = useTheme();

  if (!hasStrengthSession(session)) return null;

  const summary = t('activities.strength.a11ySummary', {
    volume: fmt.volume(session.stats.volume_kg),
    unit: fmt.unit,
    sets: session.stats.sets_completed,
    setsTotal: session.stats.sets_total,
    exercises: session.stats.exercises_completed,
    exercisesTotal: session.stats.exercises,
  });

  return (
    <TouchableOpacity
      style={[
        styles.container,
        inCard
          ? [styles.inCard, { borderColor: colors.border }]
          : [styles.framed, { backgroundColor: colors.background, borderColor: colors.border }],
      ]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.85}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={summary}
      accessibilityHint={onPress ? t('feed.viewDetails') : undefined}
    >
      <View style={[styles.section, inCard && styles.sectionInCard]}>
        <StrengthSetMosaic session={session} hideSkipped={inCard} />
      </View>
      <View
        style={[
          styles.section,
          inCard && styles.sectionInCard,
          styles.divided,
          { borderTopColor: colors.border },
        ]}
      >
        <StrengthVolumePanel session={session} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.sm,
  },
  framed: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  inCard: {
    borderTopWidth: 1,
  },
  section: {
    padding: spacing.lg,
  },
  sectionInCard: {
    paddingHorizontal: 0,
  },
  divided: {
    borderTopWidth: 1,
  },
});
