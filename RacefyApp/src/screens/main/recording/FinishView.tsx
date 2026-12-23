import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../hooks/useTheme';
import { useUnits } from '../../../hooks/useUnits';
import type { LiveActivityStats } from '../../../hooks/useLiveActivity';
import type { SportTypeWithIcon } from '../../../hooks/useSportTypes';
import type { GpsProfile } from '../../../config/gpsProfiles';
import type { Event, GeoJSONLineString, GpsPoint } from '../../../types/api';
import { RoutePreview, StatBlock } from '../../../components';
import { calculateAveragePace } from '../../../utils/paceCalculator';
import { formatTime } from '../../../utils/formatters';
import { upgradePromptEmitter } from '../../../services/upgradePromptEmitter';
import { useSubscription } from '../../../hooks/useSubscription';
import { borderRadius, fontSize, msFont, spacing } from '../../../theme';
import { Text, TextInput } from '../../../components/ui/Text';

interface FinishViewProps {
  selectedSport: SportTypeWithIcon | null;
  localDuration: number;
  currentStats: LiveActivityStats;
  distance: number;
  isLoading: boolean;
  isAuthenticated: boolean;
  /** Keeping an activity out of the feed is a paid feature (`ai_post_on_finish`). */
  canSkipAutoPost: boolean;
  gpsProfile: GpsProfile | null;
  livePoints: GpsPoint[];
  selectedEvent: Event | null;
  onShowEventSheet: () => void;
  onClearEvent: () => void;
  /** Back to the (paused) live screen — nothing is saved or lost. */
  onBack: () => void;
  /** `share: false` keeps the activity out of the feed (skip_auto_post). */
  onSave: (options: { title: string; share: boolean }) => void;
  onDiscard: () => void;
}

/**
 * The finish screen (design "Racefy v2" → FinishScreen).
 *
 * Replaces the old "stop saves immediately, then an Alert tells you what
 * happened" flow: the athlete first sees what they just did — editable title,
 * the track, the four numbers — and only then decides between keeping it private
 * and sharing it. Backing out returns to the paused activity, so a mis-held stop
 * button costs nothing.
 *
 * The design's "How did it feel?" row is deliberately absent: the API has no
 * field to put it in — see .notes/AKTYWNOSC_REDESIGN_V2.md.
 */
export function FinishView({
  selectedSport,
  localDuration,
  currentStats,
  distance,
  isLoading,
  isAuthenticated,
  canSkipAutoPost,
  gpsProfile,
  livePoints,
  selectedEvent,
  onShowEventSheet,
  onClearEvent,
  onBack,
  onSave,
  onDiscard,
}: FinishViewProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { tier } = useSubscription();
  const insets = useSafeAreaInsets();
  const { formatDistance: fmtDistance, formatPaceFromSecPerKm, getPaceUnit } = useUnits();

  const [title, setTitle] = useState(
    selectedSport ? t('recording.finish.defaultTitle', { sport: selectedSport.name }) : '',
  );

  const minDistance = gpsProfile?.minDistanceForPace ?? 50;
  const avgPace =
    currentStats.distance < minDistance
      ? '--:--'
      : formatPaceFromSecPerKm(
          calculateAveragePace(localDuration, currentStats.distance, minDistance),
        );
  const calories = Math.floor(localDuration * 0.15);
  const hasHeartRate = (currentStats.avg_heart_rate ?? 0) > 0;

  // The summary map frames the whole track, the way the saved activity will
  // show it — a live map centred on the athlete would just be a dot, and with
  // following switched off it has no camera target at all.
  const track = useMemo<GeoJSONLineString | null>(() => {
    if (livePoints.length < 2) return null;
    return {
      type: 'LineString',
      coordinates: livePoints.map((p) => [p.lng, p.lat] as [number, number]),
    };
  }, [livePoints]);

  // Free accounts get the auto-post either way; "save private" is the upsell.
  const savePrivate = () => {
    if (isAuthenticated && !canSkipAutoPost) {
      upgradePromptEmitter.emit('show', { feature: 'ai_post_on_finish', currentTier: tier });
      return;
    }
    onSave({ title, share: false });
  };

  const confirmDiscard = () => {
    Alert.alert(t('recording.discardActivity'), t('recording.discardConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('recording.discard'), style: 'destructive', onPress: onDiscard },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.iconButton, { borderColor: colors.border }]}
          onPress={onBack}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel={t('common.back')}
        >
          <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          {t('recording.finish.title')}
        </Text>
        <TouchableOpacity
          onPress={confirmDiscard}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel={t('recording.discardActivity')}
        >
          <Text style={[styles.discardLink, { color: colors.error }]}>
            {t('recording.discard')}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.card,
            { backgroundColor: colors.cardBackground, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHead}>
            <Text style={[styles.eyebrow, { color: colors.textMuted }]}>
              {(selectedSport?.name ?? t('recording.title')).toUpperCase()} ·{' '}
              {t('recording.status.finished').toUpperCase()}
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              style={[styles.titleInput, { color: colors.textPrimary }]}
              placeholder={t('recording.finish.titlePlaceholder')}
              placeholderTextColor={colors.textMuted}
              maxLength={120}
              accessibilityLabel={t('recording.finish.titlePlaceholder')}
            />
          </View>

          {track && (
            <View style={[styles.map, { borderColor: colors.border }]}>
              <RoutePreview
                trackData={track}
                height={MAP_HEIGHT}
                backgroundColor={colors.background}
                showStartMarker
                showFinishMarker
                startPoint={track.coordinates[0] as [number, number]}
                finishPoint={track.coordinates[track.coordinates.length - 1] as [number, number]}
              />
            </View>
          )}

          {/* Indoor sports and activities that never got a fix have no track to
              show; an empty map frame would only look broken. */}
          {!track && gpsProfile?.enabled !== false && (
            <View
              style={[
                styles.noTrack,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <Ionicons name="location-outline" size={18} color={colors.textMuted} />
              <Text style={[styles.noTrackText, { color: colors.textMuted }]}>
                {t('recording.finish.noTrack')}
              </Text>
            </View>
          )}

          <View style={styles.statsGrid}>
            <StatBlock
              style={styles.statCell}
              size="lg"
              accent
              label={t('recording.duration').toUpperCase()}
              value={formatTime(localDuration)}
            />
            <StatBlock
              style={styles.statCell}
              size="lg"
              label={t('recording.distance').toUpperCase()}
              value={fmtDistance(distance)}
            />
            <StatBlock
              style={styles.statCell}
              size="lg"
              label={t('recording.avgPace').toUpperCase()}
              value={avgPace}
              unit={getPaceUnit()}
            />
            {hasHeartRate ? (
              <StatBlock
                style={styles.statCell}
                size="lg"
                label={t('recording.heartRate').toUpperCase()}
                value={String(Math.round(currentStats.avg_heart_rate ?? 0))}
                unit={t('recording.bpm')}
              />
            ) : (
              <StatBlock
                style={styles.statCell}
                size="lg"
                label={t('recording.calories').toUpperCase()}
                value={String(calories)}
                unit={t('recording.kcal')}
              />
            )}
          </View>
        </View>

        {/* Event row — shows what was pinned before the start (design:
            EventFinishRow). The sheet it opens disables events of another
            discipline, so the recorded activity's type is never rewritten. */}
        <TouchableOpacity
          style={[
            styles.row,
            { backgroundColor: colors.cardBackground, borderColor: colors.border },
          ]}
          onPress={onShowEventSheet}
          activeOpacity={0.8}
          accessibilityLabel={t('eventPin.pinCta')}
        >
          <View
            style={[
              styles.rowIcon,
              { backgroundColor: selectedEvent ? colors.event : colors.background },
            ]}
          >
            <Ionicons
              name={selectedEvent ? 'calendar' : 'calendar-outline'}
              size={18}
              color={selectedEvent ? colors.onPrimary : colors.textMuted}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowLabel, { color: colors.textMuted }]}>
              {t('eventPin.eventLabel')}
            </Text>
            <Text
              style={[
                styles.rowValue,
                { color: selectedEvent ? colors.textPrimary : colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {selectedEvent
                ? selectedEvent.post?.title || t('eventDetail.untitled')
                : t('eventPin.none')}
            </Text>
            {selectedEvent && (
              <Text style={[styles.rowHint, { color: colors.textMuted }]} numberOfLines={1}>
                {[
                  selectedSport?.name,
                  `${t('eventPin.startsAt')} ${new Date(selectedEvent.starts_at).toLocaleTimeString(
                    undefined,
                    { hour: '2-digit', minute: '2-digit' },
                  )}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            )}
          </View>
          {selectedEvent ? (
            <TouchableOpacity
              onPress={onClearEvent}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel={t('eventPin.unpin')}
            >
              <Ionicons name="close-circle" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          ) : (
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          )}
        </TouchableOpacity>
      </ScrollView>

      <View
        style={[
          styles.actions,
          {
            paddingBottom: insets.bottom + spacing.lg,
            backgroundColor: colors.cardBackground,
            borderTopColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.secondaryButton, { backgroundColor: colors.background }]}
          onPress={savePrivate}
          disabled={isLoading}
          activeOpacity={0.85}
        >
          {isAuthenticated && !canSkipAutoPost && (
            <Ionicons name="lock-closed" size={14} color={colors.textMuted} />
          )}
          <Text style={[styles.secondaryText, { color: colors.textPrimary }]}>
            {t('recording.finish.savePrivate')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            { backgroundColor: colors.primary, shadowColor: colors.primary },
          ]}
          onPress={() => onSave({ title, share: isAuthenticated })}
          disabled={isLoading}
          activeOpacity={0.85}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={[styles.primaryText, { color: colors.onPrimary }]}>
              {isAuthenticated ? t('recording.finish.saveAndShare') : t('recording.saveActivity')}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

/** Tall enough for a fitted track to read as a shape, not a squiggle. */
const MAP_HEIGHT = 190;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  discardLink: {
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  card: {
    borderRadius: borderRadius.xl + 4,
    borderWidth: 1,
    overflow: 'hidden',
    paddingBottom: spacing.md,
  },
  cardHead: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  eyebrow: {
    fontSize: msFont(11),
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  titleInput: {
    marginTop: spacing.sm,
    padding: 0,
    fontSize: msFont(22),
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  map: {
    height: MAP_HEIGHT,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  noTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  noTrackText: {
    fontSize: fontSize.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    rowGap: spacing.lg,
  },
  statCell: {
    width: '50%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    fontSize: msFont(11),
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  rowValue: {
    fontSize: fontSize.md,
    fontWeight: '600',
    marginTop: 1,
  },
  rowHint: {
    fontSize: msFont(11),
    marginTop: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
  },
  secondaryButton: {
    flex: 1,
    height: 52,
    borderRadius: borderRadius.xl,
    flexDirection: 'row',
    gap: spacing.xs + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  primaryButton: {
    flex: 1.4,
    height: 52,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  primaryText: {
    fontSize: fontSize.md,
    fontWeight: '700',
  },
});
