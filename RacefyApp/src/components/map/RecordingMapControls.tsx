/**
 * RecordingMapControls - Minimalistic bottom controls overlay for map view
 * Shows essential stats and control buttons with semi-transparent background
 */

import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useTheme } from '../../hooks/useTheme';
import { spacing, borderRadius } from '../../theme/spacing';
import { formatTime, formatDistance } from '../../utils/formatters';
import { calculateAveragePace } from '../../utils/paceCalculator';
import { fontSize, msFont } from '../../theme';
import { formatPaceFromSecPerKm } from '../../utils/unitConversions';
import { Text } from '../ui/Text';

interface RecordingMapControlsProps {
  duration: number;
  distance: number;
  currentPace: number | null;
  isPaused: boolean;
  isLoading: boolean;
  onPause: () => void;
  onStop: () => void;
  onResume: () => void;

  // Shadow track feature
  shadowTrackTitle?: string | null;
  onClearShadowTrack?: () => void;
  onSelectShadowTrack?: () => void;

  // Offset from screen bottom (e.g. tab bar height + safe area inset)
  bottomOffset?: number;

  /** One-line workout status ("Goal · 5 km · 1.8 km to go"); null when no goal is set. */
  workoutLine?: string | null;
}

export function RecordingMapControls({
  duration,
  distance,
  currentPace,
  isPaused,
  isLoading,
  onPause,
  onStop,
  onResume,
  shadowTrackTitle,
  onClearShadowTrack,
  onSelectShadowTrack,
  bottomOffset,
  workoutLine,
}: RecordingMapControlsProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  // Fall back to measured tab bar height if parent didn't provide offset.
  // useBottomTabBarHeight() throws when this screen is not inside a bottom-tab
  // navigator. The hook itself is still called unconditionally (the underlying
  // useContext runs before the library throws), so hook order stays stable —
  // hence the targeted disable rather than a restructure.
  let measuredTabBarHeight = 0;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    measuredTabBarHeight = useBottomTabBarHeight();
  } catch {
    // Not inside a bottom tab navigator — leave 0
  }
  const effectiveBottom = bottomOffset ?? measuredTabBarHeight;

  // Shadow track blue color (same as map)
  const shadowTrackColor = colors.info;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.cardBackground + 'F0', bottom: effectiveBottom },
      ]}
    >
      {/* Shadow track selection/indicator */}
      {shadowTrackTitle && onClearShadowTrack ? (
        <View
          style={[
            styles.shadowTrackChip,
            { backgroundColor: shadowTrackColor + '20', borderColor: shadowTrackColor },
          ]}
        >
          <Ionicons name="map" size={14} color={shadowTrackColor} />
          <Text style={[styles.shadowTrackText, { color: colors.textPrimary }]} numberOfLines={1}>
            {shadowTrackTitle}
          </Text>
          <TouchableOpacity
            onPress={onClearShadowTrack}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close-circle" size={18} color={shadowTrackColor} />
          </TouchableOpacity>
        </View>
      ) : onSelectShadowTrack ? (
        <TouchableOpacity
          style={[
            styles.shadowTrackSelectButton,
            { backgroundColor: colors.cardBackground, borderColor: colors.border },
          ]}
          onPress={onSelectShadowTrack}
        >
          <Ionicons name="map-outline" size={16} color={colors.textMuted} />
          <Text style={[styles.shadowTrackSelectText, { color: colors.textSecondary }]}>
            {t('recording.selectShadowTrack')}
          </Text>
        </TouchableOpacity>
      ) : null}

      {/* Workout goal — one line, the map leaves no room for a bar */}
      {workoutLine ? (
        <View style={styles.workoutRow}>
          <Ionicons name="flag" size={13} color={colors.primary} />
          <Text style={[styles.workoutText, { color: colors.textSecondary }]} numberOfLines={1}>
            {workoutLine}
          </Text>
        </View>
      ) : null}

      {/* Timer display (large, centered) */}
      <Text style={[styles.timer, { color: colors.textPrimary }]}>{formatTime(duration)}</Text>

      {/* Stats row (distance, current pace, avg pace) */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {formatDistance(distance)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            {t('recording.distance')}
          </Text>
        </View>

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {formatPaceFromSecPerKm(currentPace, 'metric')}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            {t('recording.currentPace')}
          </Text>
        </View>

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {formatPaceFromSecPerKm(calculateAveragePace(duration, distance), 'metric')}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            {t('recording.avgPace')}
          </Text>
        </View>
      </View>

      {/* Control buttons */}
      <View style={styles.controlsRow}>
        {isPaused ? (
          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: colors.primary }]}
            onPress={onResume}
            disabled={isLoading}
          >
            <Ionicons name="play" size={32} color={colors.onPrimary} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: colors.primary }]}
            onPress={onPause}
            disabled={isLoading}
          >
            <Ionicons name="pause" size={32} color={colors.onPrimary} />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.controlButton, { backgroundColor: colors.error }]}
          onPress={onStop}
          disabled={isLoading}
        >
          <Ionicons name="stop" size={32} color={colors.onPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  shadowTrackChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  shadowTrackText: {
    flex: 1,
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
  shadowTrackSelectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  shadowTrackSelectText: {
    fontSize: msFont(13),
    fontWeight: '500',
  },
  workoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  workoutText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  timer: {
    fontSize: msFont(48),
    fontWeight: '200',
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: spacing.md,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: fontSize.xxl,
    fontWeight: '600',
  },
  statLabel: {
    fontSize: fontSize.sm,
    marginTop: 2,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    gap: spacing.md,
  },
  controlButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
});
