import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  RouteProp,
  TabActions,
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  triggerHaptic,
  useActivityTimer,
  useAudioCoach,
  useAudioCoachSettings,
  useAuth,
  useDefaultSport,
  useDevRunSimulator,
  useFadeToast,
  useGpsHealthCheck,
  useHealthEnrichment,
  useLiveActivityContext,
  isProvisionalActivity,
  useLiveAthleteInbox,
  useLivePreferences,
  useMapStyleCycler,
  useMilestones,
  useMilestoneTracking,
  useMyPlannedRoutes,
  plannedRouteToNearby,
  useNavVoicePref,
  useNearbyRoutes,
  useOngoingEvents,
  usePermissions,
  usePreviewLocation,
  useSportShortcuts,
  useSportTypes,
  useSubscription,
  useTheme,
  useUnits,
} from '../../hooks';
import {
  BottomSheet,
  type BottomSheetOption,
  EventSelectionSheet,
  EventPinDialog,
  FeatureGate,
  GpsHealthCheckCard,
  LiveAthleteInbox,
  LiveBroadcastControl,
  MapboxLiveMap,
  NavCueListSheet,
  RecordingMapControls,
  ScreenContainer,
} from '../../components';
import { NavigationOverlay } from '../../components';
import { useLiveNavigation } from '../../hooks/useLiveNavigation';
import { useRouteApproachPath } from '../../hooks/useRouteApproachPath';
import { useNavigationAnnouncer } from '../../hooks/useNavigationAnnouncer';
import { useRouteTurnInstructions } from '../../hooks/useRouteTurnInstructions';
import { routeKey } from '../../utils/routeKey';
import { navBannerState } from '../../utils/navigationCues';
import { usePlannedSession } from './recording/usePlannedSession';
import { IdleView } from './recording/IdleView';
import { RecordingView } from './recording/RecordingView';
import { RecordingToast } from './recording/RecordingToast';
import { MapControlsOverlay } from './recording/MapControlsOverlay';
import { useRecordingActions } from './recording/useRecordingActions';
import { FinishView } from './recording/FinishView';
import { SportSelectionModal } from './recording/SportSelectionModal';
import { SportShortcutsModal } from './recording/SportShortcutsModal';
import { RouteSelectionModal } from './recording/RouteSelectionModal';
import { WorkoutConfigModal, type QuickGoalType } from './recording/WorkoutConfigModal';
import { useWorkoutEngine } from '../../hooks/useWorkoutEngine';
import { useWorkoutCuePrefs } from '../../hooks/useWorkoutCuePrefs';
import { clearWorkoutSession } from '../../services/workout/storage';
import { cancelGoalNotification } from '../../services/workout/goalNotification';
import type { GuidedWorkout } from '../../types/workout';
import { formatPlanLabel, workoutStatusLine } from '../../utils/workoutFormat';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Event } from '../../types/api';
import * as Haptics from 'expo-haptics';
import { fontSize, heroColors, spacing } from '../../theme';
import type { MainTabParamList, RootStackParamList } from '../../navigation';
import { api } from '../../services/api';
import { logger } from '../../services/logger';
import { getErrorMessage } from '../../utils/errors';
import { formatTime } from '../../utils/formatters';
import { Text } from '../../components/ui/Text';

const MILESTONE_ORDER = [
  'first_5km',
  'first_10km',
  'first_15km',
  'first_half_marathon',
  'first_30km',
  'first_marathon',
];

const AUDIO_COACH_SETTINGS_KEY = '@racefy:audioCoach:settings';

type RecordingStatus = 'idle' | 'recording' | 'paused' | 'finished';

export function ActivityRecordingScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { formatDistance: fmtDistance, units } = useUnits();

  // Tab bar is hidden on this screen, so offset is just safe areawymoge
  const tabBarHeight = insets.bottom;
  const fabBottom = tabBarHeight + spacing.md;
  const { isAuthenticated, user } = useAuth();
  const { canUse, tier } = useSubscription();
  const canUseAdvancedStats = canUse('advanced_stats');
  const canUseAiPostOnFinish = canUse('ai_post_on_finish');
  const { requestActivityTrackingPermissions } = usePermissions();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<MainTabParamList, 'Record'>>();

  // Hide bottom tab bar when this screen is focused.
  // Cast needed: navigation is typed as NativeStack but at runtime is BottomTab navigation.
  useFocusEffect(
    useCallback(() => {
      (navigation as any).setOptions({ tabBarStyle: { display: 'none' } });
      return () => {
        (navigation as any).setOptions({ tabBarStyle: undefined });
      };
    }, [navigation]),
  );

  // Data hooks (declared early — needed for useDefaultSport below)
  const { sportTypes, isLoading: sportsLoading } = useSportTypes();

  // Bottom sheets & modals
  const [showAddOptions, setShowAddOptions] = useState(false);
  const [sportModalVisible, setSportModalVisible] = useState(false);
  const [shortcutsModalVisible, setShortcutsModalVisible] = useState(false);
  const [cueListVisible, setCueListVisible] = useState(false);
  const [eventSheetVisible, setEventSheetVisible] = useState(false);
  const [routeSelectionModalVisible, setRouteSelectionModalVisible] = useState(false);

  // Training goal (distance / time). The plan lives here; the engine hook
  // below turns it into cues and progress once recording starts.
  const [workoutPlan, setWorkoutPlan] = useState<GuidedWorkout | null>(null);
  const [workoutModalVisible, setWorkoutModalVisible] = useState(false);
  const [workoutModalType, setWorkoutModalType] = useState<QuickGoalType | undefined>(undefined);
  const { prefs: workoutCuePrefs, updatePrefs: updateWorkoutCuePrefs } = useWorkoutCuePrefs();
  const workoutToast = useFadeToast<string>();
  /** Payload: true = pinned (event tone), false = unpinned. */
  const eventToast = useFadeToast<boolean>();
  const offlineToast = useFadeToast<void>({ holdDuration: 3500 });

  // Activity options
  const [selectedSport, setSelectedSport] = useDefaultSport(
    sportTypes,
    isAuthenticated,
    sportsLoading,
  );
  const { shortcuts: shortcutSports, setIds: setShortcutIds } = useSportShortcuts(sportTypes);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [skipAutoPost, setSkipAutoPost] = useState(false);
  /**
   * Stop no longer saves on the spot — it pauses and hands over to the finish
   * screen, where the athlete names the activity and picks private vs. shared
   * (design "Racefy v2" → FinishScreen). Backing out of it resumes nothing but
   * loses nothing either: the activity stays paused.
   */
  const [showFinish, setShowFinish] = useState(false);
  // Id of the last event handed over by "Start activity" on the event screen.
  // An id rather than a flag, so a second event opened later is handled too.
  const preselectedEventHandled = useRef<number | null>(null);
  const preselectedRouteHandled = useRef<number | null>(null);
  const [eventLockDialogVisible, setEventLockDialogVisible] = useState(false);
  const isFinishingRef = useRef(false);

  // View mode state (stats vs map)
  const [viewMode, setViewMode] = useState<'stats' | 'map'>('stats');

  // Nearby routes visibility toggle (default hidden)
  const [showNearbyRoutesToggle, setShowNearbyRoutesToggle] = useState(false);

  // Map follow user state (false when user pans/zooms the map)
  const [followUser, setFollowUser] = useState(true);

  // Map style selection + the self-hiding "style changed" toast (useMapStyleCycler).
  const {
    mapStyle,
    cycle: handleMapStyleToggle,
    toastVisible: showStyleToast,
    toastOpacity: styleToastOpacity,
  } = useMapStyleCycler(viewMode);

  // Screen lock. The lock + audio-coach toasts share one self-dismissing fade
  // mechanism (useFadeToast); the boolean payload styles the toast (locked / enabled).
  const [isScreenLocked, setIsScreenLocked] = useState(false);
  const lockToast = useFadeToast<boolean>();
  const audioCoachToast = useFadeToast<boolean>();

  // Data hooks
  const {
    events: ongoingEvents,
    isLoading: eventsLoading,
    refresh: refreshOngoingEvents,
  } = useOngoingEvents();
  const { milestones: milestonesData } = useMilestones(
    isAuthenticated && canUseAdvancedStats && selectedSport ? selectedSport.id : undefined,
  );

  // Live activity context
  const {
    activity,
    isTracking,
    isPaused,
    isLoading,
    error,
    currentStats,
    hasExistingActivity,
    trackingStatus,
    gpsProfile,
    startTracking,
    pauseTracking,
    resumeTracking,
    finishTracking,
    discardTracking,
    clearError,
    livePoints,
    livePointsVersion,
    currentPosition,
  } = useLiveActivityContext();

  const isIdle = !isTracking && !isPaused;

  // Live broadcasting: state is owned here so the toggle and the incoming
  // message inbox stay in step.
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const { preferences: livePreferences } = useLivePreferences();
  /**
   * Height of the broadcast row, measured rather than assumed.
   *
   * The row sits in normal flow and pushes the map down, but the floating map
   * controls are positioned absolutely against the screen and know nothing
   * about it — so without this offset they land on top of the broadcast pill.
   * Measured because the row's height depends on the visibility label and on
   * whether the "share link" button and message inbox are present.
   */
  const [liveRowHeight, setLiveRowHeight] = useState(0);

  // Pre-run GPS health check (permissions, battery optimization, notifications)
  const { health: gpsHealth, refresh: refreshGpsHealth } = useGpsHealthCheck(
    isIdle && (gpsProfile?.enabled ?? false),
  );

  // Audio Coach — session-level toggle (overrides settings.enabled for this session only)
  const { settings: audioCoachSettings, loadSettings: loadAudioCoachSettings } =
    useAudioCoachSettings();
  useEffect(() => {
    loadAudioCoachSettings();
  }, [loadAudioCoachSettings]);
  const [audioCoachSessionEnabled, setAudioCoachSessionEnabled] = useState<boolean | null>(null);
  const isAudioCoachActive = audioCoachSessionEnabled ?? audioCoachSettings.enabled;

  // Persist audio coach session toggle to AsyncStorage so the background task respects it.
  // On Android the background location task runs continuously (even in foreground)
  // and reads settings from AsyncStorage — without this sync it ignores the toggle.
  const handleToggleAudioCoach = useCallback(() => {
    triggerHaptic();
    const newEnabled = !(audioCoachSessionEnabled ?? audioCoachSettings.enabled);
    setAudioCoachSessionEnabled(newEnabled);

    // Sync to AsyncStorage for background task
    AsyncStorage.getItem(AUDIO_COACH_SETTINGS_KEY)
      .then((json) => {
        const stored = json ? JSON.parse(json) : { ...audioCoachSettings };
        stored.enabled = newEnabled;
        AsyncStorage.setItem(AUDIO_COACH_SETTINGS_KEY, JSON.stringify(stored));
      })
      .catch(() => {});

    // Show toast
    audioCoachToast.show(newEnabled);
  }, [audioCoachSessionEnabled, audioCoachSettings, audioCoachToast]);

  // Persist the EFFECTIVE coach state (settings.enabled overridden by the
  // session toggle) at activity start — the background task reads AsyncStorage,
  // so without this a session-enabled coach stays silent in background.
  const persistEffectiveAudioCoachEnabled = useCallback(() => {
    AsyncStorage.getItem(AUDIO_COACH_SETTINGS_KEY)
      .then((json) => {
        const stored = json ? JSON.parse(json) : { ...audioCoachSettings };
        stored.enabled = isAudioCoachActive;
        return AsyncStorage.setItem(AUDIO_COACH_SETTINGS_KEY, JSON.stringify(stored));
      })
      .catch(() => {});
  }, [audioCoachSettings, isAudioCoachActive]);

  // Undo the session override in AsyncStorage (write back the persisted
  // setting) so a session-only mute/unmute doesn't leak into the next run.
  const restoreAudioCoachSettings = useCallback(() => {
    AsyncStorage.getItem(AUDIO_COACH_SETTINGS_KEY)
      .then((json) => {
        const stored = json ? JSON.parse(json) : { ...audioCoachSettings };
        stored.enabled = audioCoachSettings.enabled;
        return AsyncStorage.setItem(AUDIO_COACH_SETTINGS_KEY, JSON.stringify(stored));
      })
      .catch(() => {});
    setAudioCoachSessionEnabled(null);
    loadAudioCoachSettings();
  }, [audioCoachSettings, loadAudioCoachSettings]);

  const handleToggleLock = useCallback(() => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    const newLocked = !isScreenLocked;
    setIsScreenLocked(newLocked);
    lockToast.show(newLocked);
  }, [isScreenLocked, lockToast]);

  // DEV-only simulated run for testing the audio coach (see useDevRunSimulator).
  const devSim = useDevRunSimulator();

  const audioCoachDistanceKm =
    __DEV__ && devSim.running ? devSim.distanceKm : currentStats.distance / 1000;
  const audioCoachPace =
    __DEV__ && devSim.running
      ? devSim.pace
      : currentStats.currentPace
        ? currentStats.currentPace / 60
        : 0;

  useAudioCoach({
    settings: { ...audioCoachSettings, enabled: isAudioCoachActive || (__DEV__ && devSim.running) },
    totalDistanceKm: audioCoachDistanceKm,
    currentPaceMinPerKm: audioCoachPace,
    heartRate: currentStats.avg_heart_rate,
    previousKmPace: undefined,
    userTier: tier as any,
    // Splits come from this recording's point log (dev sim has none).
    activityId: __DEV__ && devSim.running ? null : (activity?.id ?? null),
  });

  // Preview location for map view (before tracking starts)
  // The pre-start screen is map-first, so it always wants a preview position.
  const { previewLocation } = usePreviewLocation(
    isIdle || viewMode === 'map',
    isTracking,
    isPaused,
    currentPosition,
  );

  // Nearby routes and shadow track
  const {
    nearbyRoutes,
    selectedShadowTrack,
    loadingRoutes,
    routesError,
    handleRouteSelect,
    handleClearShadowTrack,
  } = useNearbyRoutes(selectedSport?.id, currentPosition, previewLocation, viewMode);

  const { routes: myPlannedRoutes, refetch: refetchMyRoutes } = useMyPlannedRoutes(
    isAuthenticated,
    user,
  );

  // Coming back from the route library, where a route may have just been drawn.
  useFocusEffect(
    useCallback(() => {
      refetchMyRoutes();
    }, [refetchMyRoutes]),
  );

  // Merged list (my routes first, then nearby) used by both the inline horizontal
  // panel and the full-screen route-selection modal.
  // Dedup by routeKey (source + id): activity ids and planned-route ids come from
  // different tables, so a bare id would hide unrelated nearby routes.
  const mergedRoutesForPanel = useMemo(() => {
    const seen = new Set(myPlannedRoutes.map(routeKey));
    const nearbyDeduped = nearbyRoutes.filter((r) => !seen.has(routeKey(r)));
    return [...myPlannedRoutes, ...nearbyDeduped];
  }, [myPlannedRoutes, nearbyRoutes]);

  const selectedShadowTrackKey = selectedShadowTrack ? routeKey(selectedShadowTrack) : null;

  // Get ordered distance milestones
  const distanceMilestones = useMemo(() => {
    return (
      milestonesData?.distance_single
        ?.filter((m) => MILESTONE_ORDER.includes(m.type))
        ?.sort((a, b) => MILESTONE_ORDER.indexOf(a.type) - MILESTONE_ORDER.indexOf(b.type)) || []
    );
  }, [milestonesData?.distance_single]);

  const status = useMemo<RecordingStatus>(() => {
    if (!activity) return 'idle';
    if (activity.status === 'completed') return 'finished';
    if (isPaused) return 'paused';
    if (isTracking) return 'recording';
    return 'idle';
  }, [activity, isPaused, isTracking]);
  const distance = currentStats.distance;

  // Capture GPS position at the moment recording starts (for approach-path routing).
  // If GPS isn't ready yet at the start moment, retry as soon as currentPosition becomes available.
  const [recordingStartPosition, setRecordingStartPosition] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  useEffect(() => {
    if (
      (status === 'recording' || status === 'paused') &&
      !recordingStartPosition &&
      currentPosition
    ) {
      setRecordingStartPosition({ lat: currentPosition.lat, lng: currentPosition.lng });
    }
    if (status === 'idle' || status === 'finished') {
      if (recordingStartPosition) setRecordingStartPosition(null);
    }
  }, [status, currentPosition, recordingStartPosition]);

  // Map profile from sport (cycling vs walking) for approach routing
  const approachProfile: 'walking' | 'cycling' = useMemo(() => {
    const sport = selectedSport?.name?.toLowerCase() ?? '';
    return sport.includes('bike') || sport.includes('cycl') || sport.includes('rower')
      ? 'cycling'
      : 'walking';
  }, [selectedSport?.name]);

  // Turn-by-turn data for the shadow track: router turns for planned/event routes
  // (fetched from /routes/{id} if the list omitted them), derived from geometry
  // for raw GPS tracks. Feeds NavigationOverlay + voice prompts.
  const shadowTrackTurns = useRouteTurnInstructions(selectedShadowTrack);

  // Re-route from start position to nearest point on shadow track + merge geometries
  const approach = useRouteApproachPath({
    baseGeometry: selectedShadowTrack?.track_data ?? null,
    baseTurnInstructions: shadowTrackTurns,
    routeId: selectedShadowTrackKey,
    startPosition: recordingStartPosition,
    isRecording: status === 'recording',
    profile: approachProfile,
  });

  // Live navigation (Pro feature) - memoized to prevent infinite re-renders in useLiveNavigation
  const plannedRouteForNav = useMemo(() => {
    if (!selectedShadowTrack?.track_data) return null;
    // Wait until the approach hook has a result — otherwise off-route would fire immediately
    // because the raw track starts at a different position than the user.
    if (
      approach.status !== 'ready' &&
      approach.status !== 'snapped' &&
      approach.status !== 'error'
    ) {
      return null;
    }
    const geometry = approach.geometry ?? selectedShadowTrack.track_data;
    const turnInstructions = approach.turnInstructions ?? [];
    const distance = approach.totalDistance || selectedShadowTrack.distance;
    return {
      id: selectedShadowTrack.id,
      user_id: 0,
      title: selectedShadowTrack.title,
      sport_type_id: selectedShadowTrack.sport_type_id,
      profile: approachProfile,
      waypoints: [],
      geometry,
      distance,
      estimated_duration: selectedShadowTrack.duration,
      elevation_gain: selectedShadowTrack.elevation_gain,
      elevation_loss: 0,
      elevation_profile: [],
      turn_instructions: turnInstructions,
      bounds: { min_lat: 0, max_lat: 0, min_lng: 0, max_lng: 0 },
      is_public: false,
      usage_count: 0,
      created_at: selectedShadowTrack.created_at,
      updated_at: selectedShadowTrack.created_at,
    };
  }, [
    selectedShadowTrack?.id,
    selectedShadowTrack?.track_data,
    approach.status,
    approach.geometry,
    approach.turnInstructions,
    approach.totalDistance,
    approachProfile,
  ]);

  const liveNav = useLiveNavigation({
    route: plannedRouteForNav,
    currentPosition,
    currentPace: currentStats.currentPace,
    isRecording: status === 'recording',
  });

  // Voice + haptic announcements for upcoming turns and off-route warnings
  const { voiceEnabled: navVoiceEnabled, toggleVoice: toggleNavVoice } = useNavVoicePref();
  const canUseLiveNavigation = canUse('live_navigation');

  // One instruction at a time for the live screen's banner. Built from the same
  // merged route the navigation itself runs on, so the "then …" peek matches
  // what will actually be announced.
  const navBanner = useMemo(
    () =>
      canUseLiveNavigation
        ? navBannerState(plannedRouteForNav?.turn_instructions ?? [], liveNav)
        : null,
    [canUseLiveNavigation, plannedRouteForNav?.turn_instructions, liveNav],
  );

  // Pausing deactivates navigation, which resets its state to zero. The
  // directions list still has to know how far along the route the athlete is,
  // so the last live reading is kept.
  const distanceAlongRef = useRef(0);
  if (liveNav.isActive) distanceAlongRef.current = liveNav.distanceAlong;
  if (isIdle) distanceAlongRef.current = 0;

  useNavigationAnnouncer({
    enabled: navVoiceEnabled,
    nextTurn: liveNav.nextTurn,
    distanceToTurn: liveNav.distanceToTurn,
    shouldAnnounce: liveNav.shouldAnnounce,
    isOffRoute: liveNav.isOffRoute,
    isActive: liveNav.isActive,
  });

  // Accessibility: announce key recording state changes for screen readers
  const prevStatusRef = useRef<RecordingStatus | null>(null);
  useEffect(() => {
    if (prevStatusRef.current === null) {
      prevStatusRef.current = status;
      return;
    }
    if (prevStatusRef.current === status) return;
    prevStatusRef.current = status;
    if (status === 'recording' || status === 'paused' || status === 'finished') {
      AccessibilityInfo.announceForAccessibility(t(`recording.status.${status}`));
    }
  }, [status, t]);

  // Accessibility: announce GPS signal quality changes during active tracking
  const prevGpsSignalRef = useRef<string | null>(null);
  useEffect(() => {
    const signal = trackingStatus?.gpsSignal;
    if (!signal) return;
    if (prevGpsSignalRef.current === signal) return;
    const wasTracking = prevGpsSignalRef.current !== null;
    prevGpsSignalRef.current = signal;
    if (wasTracking && (status === 'recording' || status === 'paused')) {
      AccessibilityInfo.announceForAccessibility(t(`recording.gpsSignal.${signal}`));
    }
  }, [trackingStatus?.gpsSignal, status, t]);

  // Timer and milestone tracking
  const { localDuration } = useActivityTimer(activity, isTracking, isPaused);
  // Broadcasting and the spectator inbox are conversations with the server about
  // this activity. Started offline, it does not exist there yet.
  const liveActivityId = activity && !isProvisionalActivity(activity) ? activity.id : null;
  // Owned by the screen, not by the inbox line it feeds: the line is hidden
  // behind the screen lock and during pauses, and a cheer that arrives then
  // still has to be heard — polling and playback must not stop with the UI.
  const liveInbox = useLiveAthleteInbox(liveActivityId, {
    enabled: isBroadcasting,
    autoPlayTts: livePreferences.tts_incoming,
    autoPlayVoice: livePreferences.voice_incoming,
  });
  const { resetMilestones } = useMilestoneTracking(distance, distanceMilestones);

  const workout = useWorkoutEngine({
    plan: workoutPlan,
    status,
    activityId: activity?.id ?? null,
    activeSeconds: localDuration,
    // DEV: the simulated run feeds the goal exactly like it feeds the km coach.
    distanceM: __DEV__ && devSim.running ? devSim.distanceM : distance,
    cuePrefs: workoutCuePrefs,
    coachSettings: audioCoachSettings,
    tier: tier as 'free' | 'plus' | 'pro',
    isOnline: trackingStatus?.isOnline ?? true,
    units,
    onRestorePlan: setWorkoutPlan,
  });
  const workoutLabel = workoutPlan ? formatPlanLabel(workoutPlan, fmtDistance, t) : null;
  const workoutMapLine = workoutPlan
    ? workoutStatusLine(workoutPlan, workout.progress, workout.state, fmtDistance, t)
    : null;

  const openWorkoutModal = useCallback((type?: QuickGoalType) => {
    setWorkoutModalType(type);
    setWorkoutModalVisible(true);
  }, []);

  const handleApplyWorkout = useCallback(
    (plan: GuidedWorkout) => {
      setWorkoutPlan(plan);
      setWorkoutModalVisible(false);
      triggerHaptic();
      workoutToast.show(
        t('recording.workout.toastSet', { goal: formatPlanLabel(plan, fmtDistance, t) }),
      );
    },
    [workoutToast, t, fmtDistance],
  );

  const handleClearWorkout = useCallback(() => {
    const hadPlan = workoutPlan != null;
    setWorkoutPlan(null);
    setWorkoutModalVisible(false);
    if (!hadPlan) return;
    triggerHaptic();
    // Mid-run: the engine drops its state via the plan effect; storage goes here.
    void clearWorkoutSession();
    void cancelGoalNotification();
    workoutToast.show(t('recording.workout.toastCleared'));
  }, [workoutPlan, workoutToast, t]);
  const { enrichActivityWithHeartRate } = useHealthEnrichment();

  usePlannedSession({
    session: route.params?.preselectedSession,
    isIdle,
    sportTypes,
    sportsLoading,
    hasEvent: selectedEvent !== null,
    setSport: setSelectedSport,
    applyPlan: handleApplyWorkout,
    onDone: () => navigation.setParams({ preselectedSession: undefined }),
  });

  // The event's own course, loaded as the shadow track.
  const loadEventRoute = useCallback(
    (event: Event) => {
      const eventRoute = event.route;
      if (!eventRoute?.geometry) return;
      handleRouteSelect({
        id: eventRoute.id,
        title: eventRoute.title,
        distance: eventRoute.distance,
        elevation_gain: eventRoute.elevation_gain,
        duration: eventRoute.estimated_duration,
        sport_type_id: eventRoute.sport_type_id,
        user: eventRoute.user || { id: 0, name: '', username: '', avatar: '' },
        stats: { likes_count: 0, boosts_count: 0 },
        track_data: eventRoute.geometry,
        distance_from_user: 0,
        created_at: eventRoute.created_at,
        source: 'event',
        turn_instructions: eventRoute.turn_instructions ?? [],
      });
      setShowNearbyRoutesToggle(true);
    },
    [handleRouteSelect],
  );

  // Pin an event BEFORE the start. Hard rule: a pinned event owns the
  // discipline — the sport rail locks to it and the only way out is unpinning.
  const pinEvent = useCallback(
    (event: Event): boolean => {
      const eventSportTypeId = event.sport_type_id ?? event.sport_type?.id;
      const matchingSport = sportTypes.find((s) => s.id === eventSportTypeId);
      if (!matchingSport) return false;
      setSelectedEvent(event);
      setSelectedSport(matchingSport);
      loadEventRoute(event);
      return true;
    },
    [sportTypes, setSelectedSport, loadEventRoute],
  );

  // Arriving from "Start activity" on the event screen: event, discipline and
  // course are preset. Ignored while something is already recording — the
  // event and discipline never change mid-activity.
  useEffect(() => {
    const preselectedEvent = route.params?.preselectedEvent;
    if (!preselectedEvent) {
      preselectedEventHandled.current = null;
      return;
    }
    if (preselectedEventHandled.current === preselectedEvent.id) return;
    if (!isIdle || sportsLoading || sportTypes.length === 0) return;
    if (pinEvent(preselectedEvent)) {
      preselectedEventHandled.current = preselectedEvent.id;
      // Consume the param: otherwise tapping "Start activity" for the same
      // event again, after saving, would be swallowed by the guard above.
      navigation.setParams({ preselectedEvent: undefined });
    }
  }, [route.params?.preselectedEvent, sportTypes, sportsLoading, isIdle, pinEvent, navigation]);

  // Arriving from "Start activity" on a route (library long-press / route
  // detail): the route becomes the shadow track and, unless an event already
  // owns the discipline, picks the sport it was drawn for. The route is taken
  // from the athlete's own list when it is theirs, fetched otherwise (a public
  // route from someone else's library). Ignored mid-recording, like events.
  useEffect(() => {
    const routeId = route.params?.preselectedRouteId;
    if (!routeId) {
      preselectedRouteHandled.current = null;
      return;
    }
    if (preselectedRouteHandled.current === routeId) return;
    if (!isIdle || sportsLoading || sportTypes.length === 0) return;
    preselectedRouteHandled.current = routeId;

    let cancelled = false;
    const own = myPlannedRoutes.find((r) => r.id === routeId && r.source === 'planned_route');
    const load = own
      ? Promise.resolve(own)
      : api.getRoute(routeId).then((r) => plannedRouteToNearby(r, user));

    load
      .then((shadow) => {
        if (cancelled) return;
        handleRouteSelect(shadow);
        if (!selectedEvent) {
          const sport = sportTypes.find((s) => s.id === shadow.sport_type_id);
          if (sport) setSelectedSport(sport);
        }
        setViewMode('map');
        logger.activity('Route preselected for recording', { routeId });
      })
      .catch((error) => {
        if (cancelled) return;
        logger.warn('activity', 'Preselected route could not be loaded', {
          routeId,
          error: getErrorMessage(error),
        });
        Alert.alert(t('common.error'), t('routes.startFailed'));
      })
      .finally(() => {
        // Consume the param so the same route can be started again later.
        if (!cancelled) navigation.setParams({ preselectedRouteId: undefined });
      });

    return () => {
      cancelled = true;
    };
  }, [
    route.params?.preselectedRouteId,
    isIdle,
    sportsLoading,
    sportTypes,
    myPlannedRoutes,
    user,
    selectedEvent,
    handleRouteSelect,
    setSelectedSport,
    navigation,
    t,
  ]);

  // Error handling
  useEffect(() => {
    if (error) {
      Alert.alert(t('common.error'), error, [{ text: t('common.ok'), onPress: clearError }]);
    }
  }, [error, clearError, t]);

  // Load view preference from AsyncStorage
  useEffect(() => {
    AsyncStorage.getItem('@racefy_recording_view_mode')
      .then((saved) => {
        if (saved === 'map' || saved === 'stats') {
          setViewMode(saved);
        }
      })
      .catch(() => {});
  }, []);

  // Save view preference when changed
  useEffect(() => {
    if (isTracking || isPaused) {
      AsyncStorage.setItem('@racefy_recording_view_mode', viewMode).catch(() => {});
    }
  }, [viewMode, isTracking, isPaused]);

  // Auto-suggest a matching ongoing event on the finish screen (only if nothing
  // is pinned and an event of the same discipline is ongoing). Deliberately not
  // on a mere pause: a pinned event is locked while recording, so it must never
  // appear mid-activity without the athlete choosing it.
  useEffect(() => {
    if (!showFinish) return;
    if (selectedEvent) return;
    if (!selectedSport) return;
    if (!ongoingEvents.length) return;
    const sportId = selectedSport.id;
    const match = ongoingEvents.find((e) => (e.sport_type_id ?? e.sport_type?.id) === sportId);
    if (match) {
      setSelectedEvent(match);
      logger.info('activity', 'Auto-selected ongoing event matching sport', {
        eventId: match.id,
        sportId,
      });
    }
  }, [showFinish, selectedSport, ongoingEvents, selectedEvent]);

  // The route layer is a pre-start decision: drop it once the activity starts.
  // It deliberately does NOT depend on viewMode — the pre-start screen is a map
  // whatever the stats/map toggle (which now only applies while recording) says.
  useEffect(() => {
    if (!isIdle && showNearbyRoutesToggle) {
      setShowNearbyRoutesToggle(false);
    }
  }, [isIdle, showNearbyRoutesToggle]);

  // Existing activity dialog
  useEffect(() => {
    if (hasExistingActivity && activity) {
      const isInProgress = activity.status === 'in_progress';
      const messageKey = isInProgress
        ? 'recording.existingActivity.messageInProgress'
        : 'recording.existingActivity.message';
      const resumeButtonKey = isInProgress
        ? 'recording.existingActivity.continue'
        : 'recording.existingActivity.resume';

      Alert.alert(
        t('recording.existingActivity.title'),
        t(messageKey, {
          duration: formatTime(activity.duration),
          distance: fmtDistance(activity.distance),
        }),
        [
          {
            text: t(resumeButtonKey),
            onPress: async () => {
              try {
                await requestActivityTrackingPermissions();
                await resumeTracking();
              } catch (err) {
                logger.error('activity', 'Failed to resume from existing activity dialog', {
                  error: err,
                });
              }
            },
          },
          {
            text: t('recording.existingActivity.finish'),
            onPress: async () => {
              if (isFinishingRef.current) return;
              isFinishingRef.current = true;
              try {
                await finishTracking();
                Alert.alert(t('common.success'), t('recording.activitySaved'));
              } catch (err) {
                logger.error('activity', 'Failed to finish from existing activity dialog', {
                  error: err,
                });
                Alert.alert(t('recording.saveFailedTitle'), t('recording.saveFailed'));
              } finally {
                isFinishingRef.current = false;
              }
            },
          },
          {
            text: t('recording.existingActivity.discard'),
            style: 'destructive',
            onPress: async () => {
              try {
                await discardTracking();
              } catch (err) {
                logger.error('activity', 'Failed to discard from existing activity dialog', {
                  error: err,
                });
              }
            },
          },
        ],
        { cancelable: false },
      );
    }
  }, [hasExistingActivity, activity]);

  const { handleStart, handlePause, handleResume, handleStop, handleSave, handleDiscard } =
    useRecordingActions({
      t,
      navigation,
      live: {
        activity,
        isTracking,
        currentStats,
        startTracking,
        pauseTracking,
        resumeTracking,
        finishTracking,
        discardTracking,
      },
      localDuration,
      selectedSport,
      selectedEvent,
      setSelectedEvent,
      skipAutoPost,
      setSkipAutoPost,
      setShowFinish,
      setWorkoutPlan,
      isFinishingRef,
      requestActivityTrackingPermissions,
      refreshGpsHealth,
      showOfflineToast: offlineToast.show,
      distanceMilestones,
      resetMilestones,
      audioCoachSettings,
      persistEffectiveAudioCoachEnabled,
      restoreAudioCoachSettings,
      tier,
      enrichActivityWithHeartRate,
    });

  const handleRecenter = useCallback(() => {
    setFollowUser(true);
    triggerHaptic();
  }, []);
  const handleShowStats = useCallback(() => {
    logger.info('activity', 'Toggling view mode', { from: 'map', to: 'stats' });
    setViewMode('stats');
    triggerHaptic();
  }, []);
  const { toggle: toggleDevSim } = devSim;
  const handleToggleDevSim = useCallback(() => {
    toggleDevSim();
    triggerHaptic();
  }, [toggleDevSim]);
  const devSimInfoRef = useRef('');
  devSimInfoRef.current = `Distance: ${devSim.distanceKm.toFixed(2)} km\nPace: ${devSim.pace} min/km\nInterval: ${audioCoachSettings.intervalKm} km\nEnabled: ${isAudioCoachActive || devSim.running}\nLanguage: ${audioCoachSettings.language}\nStyle: ${audioCoachSettings.style}\n\n+350m every 10s → 1km every ~29s`;
  const handleDevSimInfo = useCallback(() => {
    Alert.alert('Audio Coach Sim', devSimInfoRef.current);
  }, []);

  // Bottom sheet options
  const handleEventSelect = (event: Event | null) => {
    // Finish screen: the sheet already disables other disciplines, so this only
    // re-points the recorded activity — it never touches the sport.
    if (!isIdle) {
      setSelectedEvent(event);
      return;
    }
    if (!event) {
      if (selectedEvent) eventToast.show(false);
      setSelectedEvent(null);
      return;
    }
    if (pinEvent(event)) eventToast.show(true);
  };

  const handleOpenEventSheet = () => {
    refreshOngoingEvents();
    setEventSheetVisible(true);
  };

  const handleBrowseEvents = () => navigation.dispatch(TabActions.jumpTo('Events'));

  const eventRoute = selectedEvent?.route?.geometry ? selectedEvent.route : null;
  const isEventRoute =
    !!eventRoute &&
    selectedShadowTrack?.source === 'event' &&
    selectedShadowTrack.id === eventRoute.id;
  const eventEnded = !!selectedEvent && new Date(selectedEvent.ends_at).getTime() < Date.now();

  const addActivityOptions: BottomSheetOption[] = useMemo(
    () => [
      {
        id: 'import',
        icon: 'cloud-upload-outline',
        title: t('recording.addOptions.importGpx'),
        description: t('recording.addOptions.importDescription'),
        onPress: () => navigation.navigate('GpxImport'),
        color: colors.success,
      },
    ],
    [t, colors.success, navigation],
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER: Layout Delegates (IdleView, RecordingView, PausedView are in recording/)
  // ═══════════════════════════════════════════════════════════════════════════

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER: Idle Layout
  // ═══════════════════════════════════════════════════════════════════════════
  const renderIdleLayout = () => (
    <IdleView
      selectedSport={selectedSport}
      shortcutSports={shortcutSports}
      sportsLoading={sportsLoading}
      isLoading={isLoading}
      gpsSignal={trackingStatus?.gpsSignal ?? null}
      currentPosition={currentPosition}
      previewLocation={previewLocation}
      mapStyle={mapStyle}
      livePoints={livePoints}
      livePointsVersion={livePointsVersion}
      gpsEnabled={gpsProfile?.enabled ?? false}
      onStart={handleStart}
      onSelectSport={(sport) => {
        if (!selectedEvent) setSelectedSport(sport);
      }}
      onOpenAllSports={() => setSportModalVisible(true)}
      onManageShortcuts={() => setShortcutsModalVisible(true)}
      onClose={() => navigation.dispatch(TabActions.jumpTo('Home'))}
      followUser={followUser}
      onFollowUserChanged={setFollowUser}
      onRecenter={() => {
        setFollowUser(true);
        triggerHaptic();
      }}
      onCycleMapStyle={handleMapStyleToggle}
      audioCoachActive={isAudioCoachActive}
      onToggleAudioCoach={handleToggleAudioCoach}
      routeLayerActive={showNearbyRoutesToggle}
      onRouteLayerChange={(active) => {
        setShowNearbyRoutesToggle(active);
        triggerHaptic();
      }}
      nearbyRoutes={mergedRoutesForPanel}
      selectedRouteKey={selectedShadowTrackKey}
      selectedRouteTitle={selectedShadowTrack?.title ?? null}
      plannedRoute={selectedShadowTrack?.track_data ?? null}
      onRouteSelect={handleRouteSelect}
      onOpenRoutePicker={() => setRouteSelectionModalVisible(true)}
      onClearRoute={handleClearShadowTrack}
      navTurns={shadowTrackTurns}
      navVoiceEnabled={navVoiceEnabled}
      onToggleNavVoice={toggleNavVoice}
      onOpenCueList={() => setCueListVisible(true)}
      showEventBar={isAuthenticated}
      pinnedEvent={selectedEvent}
      ongoingEventsCount={ongoingEvents.length}
      onOpenEventSheet={handleOpenEventSheet}
      onClearEvent={() => handleEventSelect(null)}
      onBrowseEvents={handleBrowseEvents}
      isEventRoute={isEventRoute}
      canRestoreEventRoute={!!eventRoute && !isEventRoute}
      onRestoreEventRoute={() => selectedEvent && loadEventRoute(selectedEvent)}
      workoutLabel={workoutLabel}
      onOpenWorkout={openWorkoutModal}
      onClearWorkout={handleClearWorkout}
      devSimRunning={devSim.running}
      onToggleDevSim={() => {
        devSim.toggle();
        triggerHaptic();
      }}
    />
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER: Recording Layout
  // ═══════════════════════════════════════════════════════════════════════════
  const renderRecordingLayout = () => (
    <RecordingView
      selectedSport={selectedSport}
      eventTitle={selectedEvent ? selectedEvent.post?.title || t('eventDetail.untitled') : null}
      eventEnded={eventEnded}
      onEventPress={() => setEventLockDialogVisible(true)}
      status={status}
      trackingStatus={trackingStatus}
      localDuration={localDuration}
      currentStats={currentStats}
      distance={distance}
      isLoading={isLoading}
      gpsProfile={gpsProfile}
      audioCoachActive={isAudioCoachActive}
      onToggleAudioCoach={handleToggleAudioCoach}
      currentPosition={currentPosition}
      mapStyle={mapStyle}
      livePoints={livePoints}
      livePointsVersion={livePointsVersion}
      followUser={followUser}
      onFollowUserChanged={setFollowUser}
      isLocked={isScreenLocked}
      onToggleLock={handleToggleLock}
      onPause={handlePause}
      onResume={handleResume}
      onStop={handleStop}
      onExpandMap={gpsProfile?.enabled ? () => setViewMode('map') : undefined}
      navigation={navBanner}
      navVoiceEnabled={navVoiceEnabled}
      onToggleNavVoice={toggleNavVoice}
      onOpenCueList={shadowTrackTurns.length > 0 ? () => setCueListVisible(true) : undefined}
      navLocked={!canUseLiveNavigation && shadowTrackTurns.length > 0}
      onUnlockNav={() => navigation.navigate('Paywall', { feature: 'live_navigation' })}
      workoutPlan={workoutPlan}
      workoutProgress={workout.progress}
      workoutState={workout.state}
      onOpenWorkout={() => openWorkoutModal()}
      onSkipSegment={workout.skip}
    />
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER: Finish Layout
  // ═══════════════════════════════════════════════════════════════════════════
  const renderFinishLayout = () => (
    <FinishView
      selectedSport={selectedSport}
      localDuration={localDuration}
      currentStats={currentStats}
      distance={distance}
      isLoading={isLoading}
      isAuthenticated={isAuthenticated}
      canSkipAutoPost={canUseAiPostOnFinish}
      gpsProfile={gpsProfile}
      livePoints={livePoints}
      selectedEvent={selectedEvent}
      onShowEventSheet={handleOpenEventSheet}
      onClearEvent={() => setSelectedEvent(null)}
      onBack={() => setShowFinish(false)}
      onSave={handleSave}
      onDiscard={handleDiscard}
    />
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER: Loading Overlay
  // ═══════════════════════════════════════════════════════════════════════════
  const renderLoadingOverlay = () => {
    if (!isLoading) return null;
    return (
      <View style={[styles.loadingOverlay, { backgroundColor: colors.background + 'CC' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          {t('common.pleaseWait')}
        </Text>
      </View>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // MAIN RENDER
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <ScreenContainer edges={['top']}>
      {/* Live broadcasting: deliberately on the recording screen itself, not in
          settings — the athlete must be able to stop sharing their real-time
          position in one tap while running. */}
      {status === 'recording' && !isScreenLocked && (
        <View
          style={[styles.liveBroadcastRow, { backgroundColor: heroColors.bg }]}
          onLayout={(e) => setLiveRowHeight(e.nativeEvent.layout.height)}
        >
          <LiveBroadcastControl
            activityId={liveActivityId}
            onBroadcastingChange={setIsBroadcasting}
          />
          {/* Spectator messages reach the athlete only while broadcasting. */}
          <LiveAthleteInbox inbox={liveInbox} isBroadcasting={isBroadcasting} />
        </View>
      )}

      {/* Main Content Based on Status and View Mode */}
      {viewMode === 'map' && !isIdle ? (
        <View style={[styles.mapContainer, { backgroundColor: colors.background }]}>
          <MapboxLiveMap
            livePoints={livePoints}
            livePointsVersion={livePointsVersion}
            currentPosition={currentPosition || previewLocation}
            gpsSignalQuality={trackingStatus?.gpsSignal || 'disabled'}
            followUser={followUser}
            mapStyle={mapStyle}
            shadowTrack={selectedShadowTrack?.track_data || null}
            selectedRouteKey={selectedShadowTrackKey}
            onRouteSelect={handleRouteSelect}
            onFollowUserChanged={setFollowUser}
            plannedRoute={selectedShadowTrack?.track_data || null}
          />

          {/* Live Navigation Overlay (Pro only) */}
          {liveNav.isActive && status === 'recording' && (
            <FeatureGate feature="live_navigation">
              <NavigationOverlay navigation={liveNav} />
            </FeatureGate>
          )}

          {/* Recording controls (recording/paused state) */}
          {(isTracking || isPaused) && (
            <RecordingMapControls
              duration={localDuration}
              distance={currentStats.distance}
              currentPace={currentStats.currentPace}
              isPaused={isPaused}
              isLoading={isLoading}
              onPause={handlePause}
              onStop={handleStop}
              onResume={handleResume}
              shadowTrackTitle={selectedShadowTrack?.title || null}
              onClearShadowTrack={handleClearShadowTrack}
              onSelectShadowTrack={() => setRouteSelectionModalVisible(true)}
              workoutLine={workoutMapLine}
            />
          )}
        </View>
      ) : (
        <>
          {status === 'idle' && (
            <>
              {gpsProfile?.enabled && (
                <GpsHealthCheckCard health={gpsHealth} onRefresh={refreshGpsHealth} />
              )}
              {renderIdleLayout()}
            </>
          )}
          {status === 'recording' && renderRecordingLayout()}
          {status === 'paused' && (showFinish ? renderFinishLayout() : renderRecordingLayout())}
        </>
      )}

      {renderLoadingOverlay()}

      {/* Floating map buttons — GPS-enabled activities only */}
      {gpsProfile?.enabled && (
        <MapControlsOverlay
          // Hidden during the paused stats view (no map → buttons would overlap the timer).
          showMapButtons={!isIdle && !isScreenLocked && viewMode === 'map'}
          // Clear the broadcast row, which sits between the header and the map.
          top={insets.top + 68 + spacing.sm + liveRowHeight}
          followUser={followUser}
          mapStyle={mapStyle}
          onRecenter={handleRecenter}
          onShowStats={handleShowStats}
          onCycleMapStyle={handleMapStyleToggle}
          showDevSim={__DEV__ && !isIdle}
          devSimBottom={fabBottom + 340}
          devSimRunning={devSim.running}
          devSimDistanceKm={devSim.distanceKm}
          onToggleDevSim={handleToggleDevSim}
          onDevSimInfo={handleDevSimInfo}
        />
      )}

      {/* Toasts */}
      {audioCoachToast.visible && (
        <RecordingToast
          opacity={audioCoachToast.opacity}
          icon={audioCoachToast.payload ? 'musical-notes' : 'musical-notes-outline'}
          text={t(
            audioCoachToast.payload
              ? 'recording.audioCoachEnabled'
              : 'recording.audioCoachDisabled',
          )}
          iconColor={audioCoachToast.payload ? '#ffffff' : colors.textSecondary}
          textColor={audioCoachToast.payload ? '#ffffff' : colors.textPrimary}
          backgroundColor={audioCoachToast.payload ? colors.primary : colors.cardBackground}
          borderColor={audioCoachToast.payload ? colors.primary : colors.border}
        />
      )}
      {lockToast.visible && (
        <RecordingToast
          opacity={lockToast.opacity}
          icon={lockToast.payload ? 'lock-closed' : 'lock-open-outline'}
          text={t(lockToast.payload ? 'recording.screenLocked' : 'recording.screenUnlocked')}
          iconColor={lockToast.payload ? '#f9fafb' : colors.textSecondary}
          textColor={lockToast.payload ? '#f9fafb' : colors.textPrimary}
          backgroundColor={lockToast.payload ? '#1f2937' : colors.cardBackground}
          borderColor={lockToast.payload ? '#374151' : colors.border}
        />
      )}
      {showStyleToast && viewMode === 'map' && (
        <RecordingToast
          opacity={styleToastOpacity}
          icon={mapStyle === 'satellite' ? 'globe' : mapStyle === 'streets' ? 'car' : 'trail-sign'}
          text={
            mapStyle === 'satellite'
              ? t('recording.mapStyleSatellite')
              : mapStyle === 'streets'
                ? t('recording.mapStyleStreets')
                : t('recording.mapStyleOutdoors')
          }
          iconColor={colors.primary}
          textColor={colors.textPrimary}
          backgroundColor={colors.cardBackground}
          borderColor={colors.border}
        />
      )}
      {offlineToast.visible && (
        <RecordingToast
          opacity={offlineToast.opacity}
          icon="cloud-offline-outline"
          text={t('recording.offlineStartToast')}
          iconColor={colors.info}
          textColor={colors.textPrimary}
          backgroundColor={colors.cardBackground}
          borderColor={colors.info}
        />
      )}
      {eventToast.visible && (
        <RecordingToast
          opacity={eventToast.opacity}
          icon={eventToast.payload ? 'lock-closed' : 'lock-open'}
          text={t(eventToast.payload ? 'eventPin.pinnedToast' : 'eventPin.unpinned')}
          iconColor={eventToast.payload ? colors.event : colors.primary}
          textColor={colors.textPrimary}
          backgroundColor={colors.cardBackground}
          borderColor={eventToast.payload ? colors.event : colors.primary}
        />
      )}
      {workoutToast.visible && (
        <RecordingToast
          opacity={workoutToast.opacity}
          icon="flag"
          text={workoutToast.payload ?? ''}
          iconColor={colors.primary}
          textColor={colors.textPrimary}
          backgroundColor={colors.cardBackground}
          borderColor={colors.primary}
        />
      )}

      <WorkoutConfigModal
        visible={workoutModalVisible}
        onClose={() => setWorkoutModalVisible(false)}
        plan={workoutPlan}
        onApply={handleApplyWorkout}
        onClear={handleClearWorkout}
        cuePrefs={workoutCuePrefs}
        onCuePrefsChange={updateWorkoutCuePrefs}
        sportTypeId={selectedSport?.id}
        initialType={workoutModalType}
        inProgress={!isIdle}
      />

      <SportSelectionModal
        visible={sportModalVisible}
        onClose={() => setSportModalVisible(false)}
        sportTypes={sportTypes}
        selectedSport={selectedSport}
        onSelect={(sport) => {
          if (!selectedEvent) setSelectedSport(sport);
        }}
      />

      {/* While recording, navigation runs on the approach-merged route, so the
          list has to be that one — otherwise the distances would not line up
          with what the banner counts down. */}
      <NavCueListSheet
        visible={cueListVisible}
        onClose={() => setCueListVisible(false)}
        title={selectedShadowTrack?.title ?? t('navigation.allDirections')}
        turns={
          isIdle ? shadowTrackTurns : (plannedRouteForNav?.turn_instructions ?? shadowTrackTurns)
        }
        distanceAlong={distanceAlongRef.current}
      />

      <SportShortcutsModal
        visible={shortcutsModalVisible}
        onClose={() => setShortcutsModalVisible(false)}
        sportTypes={sportTypes}
        shortcuts={shortcutSports}
        onSave={setShortcutIds}
      />

      {/* Bottom Sheets */}
      <BottomSheet
        visible={showAddOptions}
        onClose={() => setShowAddOptions(false)}
        title={t('recording.addOptions.title')}
        options={addActivityOptions}
      />

      <EventSelectionSheet
        visible={eventSheetVisible}
        onClose={() => setEventSheetVisible(false)}
        onSelect={handleEventSelect}
        events={ongoingEvents}
        selectedEvent={selectedEvent}
        isLoading={eventsLoading}
        sportTypes={sportTypes}
        lockedSportId={isIdle ? null : (selectedSport?.id ?? null)}
        onBrowse={isIdle ? handleBrowseEvents : undefined}
      />

      {/* Tapping the event marker mid-run: no unpin path, only finish-and-save. */}
      <EventPinDialog
        visible={eventLockDialogVisible}
        icon="lock-closed"
        title={t('eventPin.cantUnpin')}
        body={t('eventPin.cantUnpinBody')}
        primaryLabel={t('eventPin.finishSave')}
        secondaryLabel={t('eventPin.keepRecording')}
        onPrimary={() => {
          setEventLockDialogVisible(false);
          void handleStop();
        }}
        onClose={() => setEventLockDialogVisible(false)}
      />

      <RouteSelectionModal
        visible={routeSelectionModalVisible}
        onClose={() => setRouteSelectionModalVisible(false)}
        nearbyRoutes={nearbyRoutes}
        myRoutes={myPlannedRoutes}
        selectedRouteKey={selectedShadowTrackKey}
        onRouteSelect={handleRouteSelect}
        onNavigateToLibrary={() => navigation.navigate('RouteLibrary')}
        isLoading={loadingRoutes}
        error={routesError}
      />
    </ScreenContainer>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  // ─────────────────────────────────────────────────────────────────────────
  // Idle Header
  // ─────────────────────────────────────────────────────────────────────────
  liveBroadcastRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },

  // ─────────────────────────────────────────────────────────────────────────
  // Loading Overlay
  // ─────────────────────────────────────────────────────────────────────────
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: fontSize.md,
  },

  // ─────────────────────────────────────────────────────────────────────────
  // Map View
  // ─────────────────────────────────────────────────────────────────────────
  mapContainer: {
    flex: 1,
  },

  // Start FAB on map view (idle state)

  // Nearby routes toggle container and button

  // Re-center button container and button

  // Map style toggle container and button
  // DEV: Map component toggle (above re-center button)

  // Map style toast notification

  // ─────────────────────────────────────────────────────────────────────────
  // Map Top Overlay (idle + map mode)
  // ─────────────────────────────────────────────────────────────────────────
});
