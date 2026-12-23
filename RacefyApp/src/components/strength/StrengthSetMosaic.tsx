import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../hooks/useTheme';
import { borderRadius, fontSize, fontWeight, ms, spacing } from '../../theme';
import type { StrengthSessionSummary } from '../../types/api';
import { StrengthSectionLabel } from './StrengthSectionLabel';
import { isHeavierThanLastTime, isSkippedExercise } from './strengthSession';
import { useStrengthFormat } from './useStrengthFormat';
import { Text } from '../ui/Text';

const TILE_HEIGHT = ms(26);
// Tiles share the row, so the usual 3–5 sets stay on one line; more wrap.
const TILE_MIN_WIDTH = ms(38);
const TILE_MAX_WIDTH = ms(52);

/**
 * One row per exercise, one tile per set — the strength workout's "map" on the
 * feed card. Accent = done, amber = heavier than last time, dashed = skipped.
 * Tiles are visual only: each row reads out as one accessibility label.
 *
 * `hideSkipped` (feed) leaves out exercises without a single done set and only
 * counts them, so the card shows what was trained rather than what was not.
 */
export function StrengthSetMosaic({
  session,
  hideSkipped = false,
}: {
  session: StrengthSessionSummary;
  hideSkipped?: boolean;
}) {
  const { t } = useTranslation();
  const fmt = useStrengthFormat();
  const { colors } = useTheme();
  const exercises = hideSkipped
    ? session.exercises.filter((e) => !isSkippedExercise(e))
    : session.exercises;
  const hidden = session.exercises.length - exercises.length;
  const hasDashed = exercises.some((e) => e.sets.some((s) => !s.is_completed));

  return (
    <View style={styles.container}>
      <StrengthSectionLabel>{t('activities.strength.sets')}</StrengthSectionLabel>
      {exercises.map((exercise) => {
        const skipped = isSkippedExercise(exercise);
        const spoken = exercise.sets
          .map((s) => (s.is_completed ? fmt.set(s) : t('activities.strength.skippedSet')))
          .join(', ');
        return (
          <View
            key={exercise.exercise_order}
            style={styles.row}
            accessible
            accessibilityLabel={`${exercise.name}: ${spoken}`}
          >
            <Text
              style={[styles.name, { color: skipped ? colors.textMuted : colors.textPrimary }]}
              numberOfLines={1}
            >
              {exercise.name}
            </Text>
            <View style={styles.tiles}>
              {exercise.sets.map((set) =>
                set.is_completed ? (
                  <View
                    key={set.set_number}
                    testID="set-tile"
                    style={[
                      styles.tile,
                      {
                        backgroundColor: isHeavierThanLastTime(set, exercise)
                          ? colors.warning
                          : colors.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.tileText, { color: colors.onAccent }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {fmt.set(set)}
                    </Text>
                  </View>
                ) : (
                  <View
                    key={set.set_number}
                    style={[styles.tile, styles.tileSkipped, { borderColor: colors.textMuted }]}
                  />
                ),
              )}
            </View>
          </View>
        );
      })}
      {hidden > 0 && (
        <Text style={[styles.legendText, { color: colors.textMuted }]}>
          {t('activities.strength.skippedExercises', { count: hidden })}
        </Text>
      )}
      <View
        style={styles.legend}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <LegendItem color={colors.primary} label={t('activities.strength.legendDone')} />
        <LegendItem color={colors.warning} label={t('activities.strength.legendHeavier')} />
        {hasDashed && (
          <LegendItem
            dashed
            color={colors.textMuted}
            label={t('activities.strength.legendSkipped')}
          />
        )}
      </View>
    </View>
  );
}

function LegendItem({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.legendItem}>
      <View
        style={[
          styles.legendSwatch,
          dashed
            ? { borderWidth: 1, borderStyle: 'dashed', borderColor: color }
            : { backgroundColor: color },
        ]}
      />
      <Text style={[styles.legendText, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    width: ms(104),
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
  },
  tiles: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tile: {
    height: TILE_HEIGHT,
    flexGrow: 1,
    flexBasis: 0,
    minWidth: TILE_MIN_WIDTH,
    maxWidth: TILE_MAX_WIDTH,
    paddingHorizontal: 2,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileSkipped: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  tileText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.md,
    rowGap: spacing.xs,
    paddingTop: 2,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendSwatch: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  legendText: {
    fontSize: fontSize.xs,
  },
});
