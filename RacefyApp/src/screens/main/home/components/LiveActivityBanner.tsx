import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../../hooks/useTheme';
import { useUnits } from '../../../../hooks/useUnits';
import { spacing, fontSize, borderRadius, withAlpha } from '../../../../theme';
import { formatDuration } from '../../../../utils/formatDuration';
import { useLiveActivityContext } from '../../../../hooks/useLiveActivity';
import { Text } from '../../../../components/ui/Text';

interface LiveActivityBannerProps {
  onPress: () => void;
}

/**
 * Reads the live stats itself: it is the only part of Home that has to re-render every
 * second while recording, so the rest of the screen reads just the status context.
 */
export const LiveActivityBanner = React.memo(function LiveActivityBanner({
  onPress,
}: LiveActivityBannerProps) {
  const { isTracking: isActive, isPaused, currentStats } = useLiveActivityContext();
  const { duration, distance } = currentStats;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { formatDistance } = useUnits();
  const [pulseAnim] = useState(new Animated.Value(1));

  // Pulse animation for the recording indicator
  useEffect(() => {
    if (isActive && !isPaused) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [isActive, isPaused, pulseAnim]);

  if (!isActive) {
    return null;
  }

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: isPaused ? colors.warning : colors.error }]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View style={styles.leftSection}>
        <Animated.View
          style={[
            styles.recordingDot,
            { backgroundColor: withAlpha(colors.onPrimary, 0.3) },
            { transform: [{ scale: isPaused ? 1 : pulseAnim }] },
          ]}
        >
          <View
            style={[
              styles.dot,
              { backgroundColor: colors.onPrimary },
              isPaused && styles.pausedDot,
            ]}
          />
        </Animated.View>
        <View style={styles.textContainer}>
          <Text style={[styles.statusText, { color: colors.onPrimary }]}>
            {isPaused
              ? t('home.liveActivity.paused', 'Activity Paused')
              : t('home.liveActivity.recording', 'Recording Activity')}
          </Text>
          <Text style={[styles.statsText, { color: withAlpha(colors.onPrimary, 0.9) }]}>
            {formatDuration(duration)} • {formatDistance(distance)}
          </Text>
        </View>
      </View>

      <View style={styles.rightSection}>
        <Text style={[styles.tapText, { color: withAlpha(colors.onPrimary, 0.8) }]}>
          {t('home.liveActivity.tap', 'Tap to view')}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={withAlpha(colors.onPrimary, 0.8)} />
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  recordingDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pausedDot: {
    width: 8,
    height: 10,
    borderRadius: 2,
  },
  textContainer: {
    flex: 1,
  },
  statusText: {
    fontSize: fontSize.sm,
    fontWeight: '700',
  },
  statsText: {
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tapText: {
    fontSize: fontSize.xs,
    marginRight: spacing.xs,
  },
});
