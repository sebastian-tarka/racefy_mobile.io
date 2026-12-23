import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { useKeepAwake } from 'expo-keep-awake';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { openExternalUrl } from '../../utils/externalLinks';
import { ScreenContainer, ScreenHeader } from '../../components';
import { useTheme } from '../../hooks/useTheme';
import { useWorkoutSession } from '../../hooks/useWorkoutSession';
import { playCue } from '../../services/workout/cues';
import {
  cancelRestEndNotification,
  scheduleRestEndNotification,
} from '../../services/strength/restTimerNotification';
import { borderRadius, fontSize, heroColors, msFont, spacing } from '../../theme';
import type { RootStackParamList } from '../../navigation/types';
import type { Exercise, ExerciseReference, WorkoutSessionExercise } from '../../types/workouts';
import { formatTime } from '../../utils/formatters';
import { formatTarget } from '../../utils/workoutPlanFormat';
import { api } from '../../services/api';
import { emitRefresh } from '../../services/refreshEvents';
import { CompleteSessionSheet } from './components/CompleteSessionSheet';
import { SessionSetRow, type Draft } from './components/SessionSetRow';
import { WorkoutSessionSummary } from './components/WorkoutSessionSummary';
import { ResumeSessionSheet } from './components/ResumeSessionSheet';
import { ExerciseHistoryModal } from './components/ExerciseHistoryModal';
import { ExercisePickerModal } from './components/ExercisePickerModal';
import { getErrorMessage, isNetworkFailure } from '../../utils/errors';
import { LONG_SESSION_SECONDS, MAX_SESSION_DURATION_SECONDS } from '../../utils/sessionDuration';
import { Text } from '../../components/ui/Text';

type Props = NativeStackScreenProps<RootStackParamList, 'WorkoutSession'>;

/**
 * Screen B — the live checklist. Stopwatch of active time (idle breaks left out), one expanded
 * exercise (the one holding the next open set), set rows with weight and
 * reps / seconds, Start → Done, a rest countdown with cue + vibration +
 * notification, "+ set", history per exercise, finish or skip.
 */
export function WorkoutSessionScreen({ navigation, route }: Props) {
  const { sessionId } = route.params;
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  useKeepAwake();

  const onError = useCallback((message: string) => Alert.alert('', message), []);
  const s = useWorkoutSession(sessionId, onError);
  const { session, rest, restRemaining, activeSetId } = s;

  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  /**
   * One exercise fills the screen at a time (design "Racefy v2" →
   * StrengthSessionScreen). It follows the next open set on its own; the
   * progress segments in the header let the athlete override that.
   */
  const [currentOrder, setCurrentOrder] = useState<number | null>(null);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [history, setHistory] = useState<{ id: number; name: string } | null>(null);
  const [result, setResult] = useState<{ activityId: number | null } | null>(null);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [isResuming, setIsResuming] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isAddingExercise, setIsAddingExercise] = useState(false);

  const formatDay = useCallback(
    (iso: string) =>
      new Date(iso).toLocaleDateString(i18n.language, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }),
    [i18n.language],
  );

  /** A skipped session is not the end of it — it can be brought back, here or
   *  from the calendar, onto its own day or onto today. */
  const resume = async (scheduledFor?: string) => {
    if (!session) return;
    setIsResuming(true);
    try {
      await api.resumeWorkoutSession(session.id, scheduledFor);
      emitRefresh('workouts');
      setResumeOpen(false);
      setResult(null);
      await s.reload();
    } catch (error) {
      Alert.alert('', getErrorMessage(error) || t('common.error'));
    } finally {
      setIsResuming(false);
    }
  };

  const inProgress = session?.status === 'in_progress';

  // Which exercise is open: the one with the next set, unless the athlete tapped another.
  const activeOrder =
    session?.exercises?.find((ex) => ex.sets.some((x) => x.id === activeSetId))?.exercise_order ??
    null;
  const lastActiveOrderRef = useRef<number | null>(null);
  useEffect(() => {
    if (activeOrder !== lastActiveOrderRef.current) {
      lastActiveOrderRef.current = activeOrder;
      setCurrentOrder(activeOrder);
    }
  }, [activeOrder]);

  // Rest: schedule the safety-net notification when it starts, cue when it ends.
  const restEndsAtRef = useRef<number | null>(null);
  useEffect(() => {
    if (!rest) {
      restEndsAtRef.current = null;
      void cancelRestEndNotification();
      return;
    }
    if (restEndsAtRef.current === rest.endsAt) return;
    restEndsAtRef.current = rest.endsAt;
    const nextEx = session?.exercises?.find((ex) => ex.sets.some((x) => x.id === activeSetId));
    void scheduleRestEndNotification((rest.endsAt - Date.now()) / 1000, {
      title: t('strengthPlans.session.notification.title'),
      body: t('strengthPlans.session.notification.body', {
        exercise: nextEx?.exercise?.name ?? '',
      }),
    });
  }, [rest, session?.exercises, activeSetId, t]);

  useEffect(() => {
    if (rest && restRemaining === 0) {
      void cancelRestEndNotification();
      void playCue('go');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      s.finishRest(rest.seconds);
    }
    // finishRest is stable per rest; restRemaining ticks once per second.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restRemaining]);

  useEffect(() => () => void cancelRestEndNotification(), []);

  const setDraft = useCallback(
    (setId: number, patch: Partial<Draft>, base: Draft) =>
      setDrafts((prev) => ({ ...prev, [setId]: { ...base, ...prev[setId], ...patch } })),
    [],
  );

  const openVideo = (url: string) => void openExternalUrl(url);

  // The clock already leaves idle breaks out; still over 4h means something
  // odd (a set left started overnight), so the sheet asks for the real duration.
  const durationPrompt =
    s.elapsedSeconds > LONG_SESSION_SECONDS
      ? { suggested: s.elapsedSeconds <= MAX_SESSION_DURATION_SECONDS ? s.elapsedSeconds : null }
      : null;

  const finish = async (input: Parameters<typeof s.complete>[0]) => {
    try {
      const outcome = await s.complete({
        ...input,
        duration_seconds: Math.min(
          input.duration_seconds ?? s.elapsedSeconds,
          MAX_SESSION_DURATION_SECONDS,
        ),
      });
      setCompleteOpen(false);
      setResult({ activityId: outcome.queued ? null : outcome.activityId });
    } catch (error) {
      Alert.alert('', getErrorMessage(error) || t('common.error'));
    }
  };

  /**
   * An exercise picked mid-session goes in as an ad-hoc group at the end. The
   * picker can hand back a brand-new name — that one is created in the
   * library first, since a set needs an exercise id.
   */
  const addExercise = async (ref: ExerciseReference, exercise?: Exercise) => {
    setPickerOpen(false);
    setIsAddingExercise(true);
    try {
      let exerciseId = ref.id ?? exercise?.id ?? null;
      if (exerciseId == null && ref.name) {
        exerciseId = (await api.createExercise({ name: ref.name })).id;
      }
      if (exerciseId == null) return;
      const created = await s.addSet({ exercise_id: exerciseId });
      if (created) setCurrentOrder(created.exercise_order);
    } catch (error) {
      // Only creating the exercise by name can throw here; addSet reports its own errors.
      Alert.alert(
        '',
        isNetworkFailure(error)
          ? t('strengthPlans.session.offline.addExercise')
          : getErrorMessage(error) || t('common.error'),
      );
    } finally {
      setIsAddingExercise(false);
    }
  };

  // Back from ExerciseForm with a freshly created exercise: add it, once.
  const addExerciseId = route.params.addExerciseId;
  useEffect(() => {
    if (addExerciseId == null || !session) return;
    navigation.setParams({ addExerciseId: undefined });
    void addExercise({ id: addExerciseId });
    // addExercise is recreated every render; the param is what triggers this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addExerciseId, session != null]);

  /** Nothing logged in a free-form session: the API will not complete it — throw it away. */
  const discardSession = () =>
    Alert.alert('', t('strengthPlans.session.freeform.confirmDiscard'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('strengthPlans.session.freeform.discard'),
        style: 'destructive',
        onPress: async () => {
          try {
            await s.discard();
            navigation.goBack();
          } catch (error) {
            Alert.alert('', getErrorMessage(error) || t('common.error'));
          }
        },
      },
    ]);

  /** Finishing a free-form session with no completed set would be refused — say why first. */
  const openFinish = () => {
    if (session?.is_freeform && (session.stats?.sets_completed ?? 0) === 0) {
      Alert.alert('', t('strengthPlans.session.freeform.nothingLogged'), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('strengthPlans.session.freeform.discard'),
          style: 'destructive',
          onPress: discardSession,
        },
      ]);
      return;
    }
    setCompleteOpen(true);
  };

  const skipSession = () =>
    Alert.alert('', t('strengthPlans.session.confirmSkip'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('strengthPlans.session.skipSession'),
        style: 'destructive',
        onPress: async () => {
          try {
            await s.skip();
            setResult({ activityId: null });
          } catch (error) {
            Alert.alert('', getErrorMessage(error) || t('common.error'));
          }
        },
      },
    ]);

  /**
   * Leaving does not end the session — the server keeps it open and the
   * "Resume" banner brings the athlete back from anywhere in the app, the same
   * way a running activity works. A confirmation dialog in front of a harmless
   * action only made the session feel like a place you were locked into.
   */
  const leave = () => navigation.goBack();

  const { removeSet } = s;
  const confirmRemoveSet = useCallback(
    (setId: number) =>
      Alert.alert('', t('strengthPlans.session.deleteSetConfirm'), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('strengthPlans.session.removeSet'),
          style: 'destructive',
          onPress: () => void removeSet(setId),
        },
      ]),
    [t, removeSet],
  );

  // ── render helpers ────────────────────────────────────────────────────────

  /** Heading for the exercise currently on screen — no accordion, no chevron. */
  const renderExerciseHead = (ex: WorkoutSessionExercise) => {
    const target = `${ex.planned.sets} × ${formatTarget(ex.planned.target_type, ex.planned.reps_min, ex.planned.reps_max, t)}${
      ex.planned.rest_seconds
        ? ` · ${ex.planned.rest_seconds} ${t('strengthPlans.session.sec')}`
        : ''
    }`;
    const lastWeight = ex.sets[0]?.planned.suggested_weight_kg;

    return (
      <View style={styles.exerciseHead}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.exerciseName, { color: colors.textPrimary }]}>
            {ex.exercise?.name ?? '—'}
          </Text>
          <Text style={[styles.exerciseTarget, { color: colors.primary }]}>
            {target}
            {lastWeight != null
              ? ` · ${t('strengthPlans.session.suggested', { kg: lastWeight })}`
              : ''}
          </Text>
          {(ex.load_note || ex.notes) && (
            <Text style={[styles.exerciseNotes, { color: colors.textSecondary }]}>
              {[ex.load_note, ex.notes].filter(Boolean).join(' · ')}
            </Text>
          )}
        </View>

        <View style={styles.exerciseActions}>
          {ex.video_url ? (
            <TouchableOpacity
              style={[styles.squareButton, { borderColor: colors.border }]}
              onPress={() => openVideo(ex.video_url as string)}
              accessibilityLabel={t('strengthPlans.actions.openVideo')}
            >
              <Ionicons name="logo-youtube" size={20} color={colors.error} />
            </TouchableOpacity>
          ) : null}
          {ex.exercise && (
            <TouchableOpacity
              style={[styles.squareButton, { borderColor: colors.border }]}
              onPress={() => setHistory({ id: ex.exercise!.id, name: ex.exercise!.name })}
              accessibilityLabel={t('strengthPlans.session.history')}
            >
              <Ionicons name="stats-chart-outline" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  // ── screen ────────────────────────────────────────────────────────────────

  if (s.isLoading || !session) {
    return (
      <ScreenContainer edges={['top']}>
        <ScreenHeader title="" showBack onBack={() => navigation.goBack()} />
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      </ScreenContainer>
    );
  }

  if (result || session.status !== 'in_progress') {
    return (
      <ScreenContainer edges={['top']} style={{ backgroundColor: heroColors.bg }}>
        <WorkoutSessionSummary
          session={session}
          activityId={result?.activityId ?? session.activity_id}
          elapsedSeconds={s.elapsedSeconds}
          pendingCount={s.pendingCount}
          onResumeSkipped={() => setResumeOpen(true)}
          onOpenActivity={(activityId) => navigation.replace('ActivityDetail', { activityId })}
          onBack={() => navigation.goBack()}
        />

        <ResumeSessionSheet
          visible={resumeOpen}
          skippedOn={session.scheduled_for}
          workoutName={session.workout_name}
          isBusy={isResuming}
          onClose={() => setResumeOpen(false)}
          onConfirm={(scheduledFor) => void resume(scheduledFor)}
          formatDate={formatDay}
        />
      </ScreenContainer>
    );
  }

  const stats = session.stats;
  const exercises = session.exercises ?? [];
  const index = Math.max(
    0,
    exercises.findIndex((ex) => ex.exercise_order === currentOrder),
  );
  const current = exercises[index] ?? exercises[0];
  const next = exercises[index + 1];
  const currentDone = current ? current.sets.every((x) => x.is_completed) : false;
  // Nothing logged yet: moving on is a skip, and the button should say so.
  // There is no per-exercise "skipped" state to write — the API skips whole
  // sessions, not exercises — so the exercise simply stays at zero sets, which
  // is what the summary already shows.
  const currentUntouched = current ? current.sets.every((x) => !x.is_completed) : false;

  return (
    <ScreenContainer edges={['top']} style={{ backgroundColor: heroColors.bg }}>
      {/* Dark session header: what, how far in, how long, how much moved. */}
      <View style={styles.sessionHeader}>
        <View style={styles.sessionHeaderRow}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={leave}
            accessibilityLabel={t('common.close')}
          >
            <Ionicons name="close" size={18} color={heroColors.ink} />
          </TouchableOpacity>

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.sessionName} numberOfLines={1}>
              {session.workout_name}
            </Text>
            <Text style={styles.sessionMeta} numberOfLines={1}>
              {exercises.length > 0
                ? `${t('strengthPlans.session.exerciseOf', {
                    index: index + 1,
                    total: exercises.length,
                  })} · ${t('strengthPlans.session.progress', {
                    done: stats?.sets_completed ?? 0,
                    total: stats?.sets_total ?? 0,
                  })}`
                : t('strengthPlans.session.freeform.subtitle')}
            </Text>
            {s.pendingCount > 0 && (
              <View style={styles.offlineChip}>
                <Ionicons name="cloud-offline-outline" size={12} color={heroColors.inkSoft} />
                <Text style={styles.offlineChipText} numberOfLines={1}>
                  {t('strengthPlans.session.offline.pending', { count: s.pendingCount })}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.sessionClockBlock}>
            <Text style={styles.sessionClock}>{formatTime(s.elapsedSeconds)}</Text>
            <Text style={styles.sessionVolume}>
              {t('strengthPlans.session.volume', { kg: Math.round(stats?.volume_kg ?? 0) })}
            </Text>
          </View>
        </View>

        {/* One segment per exercise — how much of each is logged, and a way in. */}
        <View style={styles.segments}>
          {exercises.map((ex) => {
            const done = ex.sets.filter((x) => x.is_completed).length;
            const pct = ex.sets.length ? done / ex.sets.length : 0;
            const isCurrent = ex.exercise_order === current?.exercise_order;
            return (
              <TouchableOpacity
                key={ex.exercise_order}
                style={[
                  styles.segment,
                  {
                    height: isCurrent ? 10 : 6,
                    backgroundColor: isCurrent
                      ? 'rgba(250,250,247,0.32)'
                      : 'rgba(250,250,247,0.18)',
                  },
                ]}
                onPress={() => setCurrentOrder(ex.exercise_order)}
                accessibilityLabel={ex.exercise?.name ?? undefined}
              >
                <View
                  style={[
                    styles.segmentFill,
                    { width: `${Math.round(pct * 100)}%`, backgroundColor: heroColors.primary },
                  ]}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.sheet, { backgroundColor: colors.background }]}>
        {/* Rest */}
        {rest && restRemaining != null && restRemaining > 0 && (
          <View style={[styles.restBar, { backgroundColor: colors.warningLight }]}>
            <View style={[styles.restIcon, { backgroundColor: colors.warning }]}>
              <Ionicons name="hourglass-outline" size={17} color={colors.onPrimary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.restTitle, { color: colors.warning }]}>
                {t('strengthPlans.session.rest')}
              </Text>
              <View style={[styles.restTrack, { backgroundColor: colors.warning + '33' }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      backgroundColor: colors.warning,
                      width: `${Math.round((restRemaining / rest.seconds) * 100)}%`,
                    },
                  ]}
                />
              </View>
            </View>
            <Text style={[styles.restClock, { color: colors.warning }]}>
              {formatTime(restRemaining)}
            </Text>
            <TouchableOpacity onPress={() => s.extendRest(30)} hitSlop={6}>
              <Text style={[styles.restAction, { color: colors.textSecondary }]}>
                {t('strengthPlans.session.plus30')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                void cancelRestEndNotification();
                s.finishRest(rest.seconds - restRemaining);
              }}
              hitSlop={6}
            >
              <Text style={[styles.restAction, { color: colors.warning }]}>
                {t('strengthPlans.session.skipRest')}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Free-form session, nothing added yet: the screen's only job is the first exercise. */}
          {!current && (
            <View style={styles.empty}>
              <Ionicons name="barbell-outline" size={48} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {t('strengthPlans.session.freeform.emptyTitle')}
              </Text>
              <Text style={[styles.emptyHint, { color: colors.textSecondary }]}>
                {t('strengthPlans.session.freeform.emptyHint')}
              </Text>
            </View>
          )}

          {current && renderExerciseHead(current)}

          {/* Column headers make the two number fields unambiguous. */}
          {current && (
            <View style={styles.columns}>
              <Text style={[styles.column, styles.columnNo, { color: colors.textMuted }]}>
                {t('strengthPlans.session.setColumn')}
              </Text>
              <Text style={[styles.column, { color: colors.textMuted }]}>
                {t(
                  current.planned.target_type === 'seconds'
                    ? 'strengthPlans.session.sec'
                    : 'strengthPlans.session.reps',
                )}
              </Text>
              <Text style={[styles.column, { color: colors.textMuted }]}>
                {t('strengthPlans.session.kg')}
              </Text>
              <View style={styles.columnAction} />
            </View>
          )}

          {current?.sets.map((set) => (
            <SessionSetRow
              key={set.id}
              set={set}
              override={drafts[set.id]}
              isActive={set.id === activeSetId}
              inProgress={inProgress}
              onDraftChange={setDraft}
              onStart={s.startSet}
              onComplete={s.completeSet}
              onReopen={s.reopenSet}
              onRemove={confirmRemoveSet}
            />
          ))}

          {/* A prescribed exercise adds a set from its plan row; one added
              mid-session (ad hoc) has no plan row, so it goes by exercise id. */}
          {inProgress && current && (current.workout_exercise_id != null || current.exercise) && (
            <TouchableOpacity
              style={[styles.addSet, { borderColor: colors.border }]}
              onPress={() =>
                void s.addSet(
                  current.workout_exercise_id != null
                    ? { workout_exercise_id: current.workout_exercise_id }
                    : { exercise_id: current.exercise!.id },
                )
              }
            >
              <Ionicons name="add" size={16} color={colors.textSecondary} />
              <Text style={[styles.addSetText, { color: colors.textSecondary }]}>
                {t('strengthPlans.session.addSet')}
              </Text>
            </TouchableOpacity>
          )}

          {inProgress && (
            <TouchableOpacity
              style={[
                styles.addExercise,
                current
                  ? { borderColor: colors.border }
                  : { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => setPickerOpen(true)}
              disabled={isAddingExercise}
            >
              {isAddingExercise ? (
                <ActivityIndicator color={current ? colors.primary : colors.onPrimary} />
              ) : (
                <>
                  <Ionicons
                    name="add-circle-outline"
                    size={18}
                    color={current ? colors.primary : colors.onPrimary}
                  />
                  <Text
                    style={[
                      styles.addExerciseText,
                      { color: current ? colors.primary : colors.onPrimary },
                    ]}
                  >
                    {t(
                      current
                        ? 'strengthPlans.session.freeform.addExercise'
                        : 'strengthPlans.session.freeform.addFirstExercise',
                    )}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {/* Skipping a free-form session would only leave an empty "skipped"
              row behind — there is no planned day to account for. */}
          <TouchableOpacity
            onPress={session.is_freeform ? discardSession : skipSession}
            style={styles.skipSession}
          >
            <Text style={[styles.skipSessionText, { color: colors.textMuted }]}>
              {t(
                session.is_freeform
                  ? 'strengthPlans.session.freeform.discard'
                  : 'strengthPlans.session.skipSession',
              )}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Footer: moving on and finishing never scroll out of reach. An empty
            free-form session has nothing to move between or finish yet. */}
        {current && (
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <TouchableOpacity
              style={[
                styles.footerBack,
                { borderColor: colors.border, opacity: index === 0 ? 0.5 : 1 },
              ]}
              onPress={() => setCurrentOrder(exercises[index - 1]?.exercise_order ?? null)}
              disabled={index === 0}
              accessibilityLabel={t('strengthPlans.session.prevExercise')}
            >
              <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
            </TouchableOpacity>

            {next ? (
              <TouchableOpacity
                // Outlined while sets remain: the set's own button is the main
                // action, moving on early should not compete with it.
                style={[
                  styles.footerPrimary,
                  currentDone
                    ? [styles.footerShadow, { backgroundColor: colors.primary }]
                    : [styles.footerSecondary, { borderColor: colors.border }],
                ]}
                onPress={() => setCurrentOrder(next.exercise_order)}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.footerPrimaryText,
                    { color: currentDone ? colors.onPrimary : colors.textPrimary },
                  ]}
                  numberOfLines={1}
                >
                  {t(
                    currentUntouched
                      ? 'strengthPlans.session.skipExercise'
                      : 'strengthPlans.session.next',
                    { name: next.exercise?.name ?? '' },
                  )}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color={currentDone ? colors.onPrimary : colors.textPrimary}
                />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[
                  styles.footerPrimary,
                  styles.footerShadow,
                  { backgroundColor: colors.primary, shadowColor: colors.primary },
                ]}
                onPress={openFinish}
                activeOpacity={0.85}
              >
                <Text style={[styles.footerPrimaryText, { color: colors.onPrimary }]}>
                  {t('strengthPlans.session.finish')}
                </Text>
              </TouchableOpacity>
            )}

            {/* Finishing was only reachable from the last exercise: until then the
              primary button said "Next", and the only way out was "Skip
              session", which saves nothing. Half a workout is still a workout,
              so ending it early has to keep it. */}
            {next && (
              <TouchableOpacity
                style={[styles.footerFinish, { borderColor: colors.border }]}
                onPress={openFinish}
                accessibilityLabel={t('strengthPlans.session.finish')}
              >
                <Ionicons name="flag" size={20} color={colors.primary} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      <CompleteSessionSheet
        visible={completeOpen}
        onClose={() => setCompleteOpen(false)}
        onSubmit={finish}
        durationPrompt={durationPrompt}
        summary={{
          setsCompleted: stats?.sets_completed ?? 0,
          setsTotal: stats?.sets_total ?? 0,
          volumeKg: stats?.volume_kg ?? 0,
          seconds: s.elapsedSeconds,
        }}
      />
      <ExerciseHistoryModal
        exerciseId={history?.id ?? null}
        exerciseName={history?.name ?? ''}
        onClose={() => setHistory(null)}
      />
      <ExercisePickerModal
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(ref, exercise) => void addExercise(ref, exercise)}
        onCreateWithForm={(name) => {
          setPickerOpen(false);
          navigation.navigate('ExerciseForm', {
            name: name || undefined,
            addToSessionId: sessionId,
          });
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  // ── dark session header ──
  sessionHeader: {
    backgroundColor: heroColors.bg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  sessionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: heroColors.surfaceStrong,
    borderWidth: 1,
    borderColor: heroColors.line,
  },
  sessionName: {
    color: heroColors.ink,
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  sessionMeta: {
    color: heroColors.inkSoft,
    fontSize: fontSize.xs,
    marginTop: 1,
  },
  offlineChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  offlineChipText: {
    color: heroColors.inkSoft,
    fontSize: fontSize.xs,
  },
  sessionClockBlock: {
    alignItems: 'flex-end',
  },
  sessionClock: {
    color: heroColors.ink,
    fontSize: msFont(19),
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  sessionVolume: {
    color: heroColors.inkSoft,
    fontSize: msFont(11),
    fontVariant: ['tabular-nums'],
  },
  segments: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 10,
  },
  segment: {
    flex: 1,
    borderRadius: 5,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  segmentFill: {
    height: '100%',
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  // ── current exercise ──
  exerciseHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
  },
  exerciseTarget: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: 3,
  },
  exerciseActions: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  squareButton: {
    width: 42,
    height: 42,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs + 2,
    marginTop: spacing.sm,
  },
  column: {
    flex: 1,
    fontSize: msFont(11),
    fontWeight: '600',
    letterSpacing: 1,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  columnNo: {
    flex: 0,
    width: 44,
  },
  columnAction: {
    width: 52,
  },
  skipSession: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  skipSessionText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  // ── footer ──
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderTopWidth: 1,
  },
  footerBack: {
    width: 56,
    height: 52,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerFinish: {
    width: 56,
    height: 52,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerPrimary: {
    flex: 1,
    height: 52,
    borderRadius: borderRadius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  // Filled buttons only: Android draws the elevation shadow through a
  // transparent background.
  footerShadow: {
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  footerSecondary: {
    borderWidth: 1,
  },
  footerPrimaryText: {
    fontSize: fontSize.md,
    fontWeight: '700',
    flexShrink: 1,
  },
  // ── summary ──
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  restBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.lg,
  },
  restIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restClock: {
    fontSize: msFont(20),
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  restTitle: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  restTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 4,
  },
  restAction: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
    gap: spacing.sm,
  },
  exerciseName: {
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  exerciseNotes: {
    fontSize: fontSize.xs,
    lineHeight: 16,
  },
  addSet: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    height: 44,
    marginTop: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  addSetText: {
    fontSize: fontSize.sm,
    fontWeight: '700',
  },
  addExercise: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    height: 48,
    marginTop: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  addExerciseText: {
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyHint: {
    fontSize: fontSize.sm,
    lineHeight: 20,
    textAlign: 'center',
  },
});
