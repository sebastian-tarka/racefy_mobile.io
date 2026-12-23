import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { MainTabParamList } from '../../navigation/types';
import type {
  HomeCtaAction,
  HomeSection,
  TodaysTrainingSessionMeta,
  TrainingTip,
} from '../../types/api';
import { useTabBarPadding } from '../../navigation/useTabBarPadding';
import { executeCtaActionFromTab } from '../../utils/homeNavigation';

// Hooks
import { useAuth } from '../../hooks/useAuth';
import { usePointStats } from '../../hooks/usePointStats';
import { useRankDelta } from '../../hooks/useRankDelta';
import { useRewards } from '../../hooks/useRewards';
import { CompetitionStandingSection } from './home/components/CompetitionStandingSection';
import { ResumeSessionBanner } from '../workouts/components/ResumeSessionBanner';
import { useLiveActivityStatus } from '../../hooks/useLiveActivity';
import { useNotifications } from '../../hooks/useNotifications';
import { useHomeData } from '../../hooks/useHomeData';
import { useHomeConfig } from '../../hooks/useHomeConfig';
import { useWeeklyStreak } from '../../hooks/useWeeklyStreak';
import { useTrainingReminders } from '../../hooks/useTrainingReminders';
import { useNextWorkoutSession } from '../../hooks/useNextWorkoutSession';
import { useFriendsToday } from '../../hooks/useFriendsToday';
import { useStartWorkoutSession } from '../../hooks/useStartWorkoutSession';

// Services
import { api } from '../../services/api';
import { logger } from '../../services/logger';
import { homeAnalytics } from '../../services/homeAnalytics';
import { useRefreshOn } from '../../services/refreshEvents';

// Theme
import { spacing } from '../../theme';

// Components
import { getSectionWeather } from './home/components/sections';
import {
  CollapsibleTipCard,
  FriendsTodayCard,
  HomeHeader,
  LiveActivityBanner,
  LiveEventsCard,
  PrimaryCTA,
  QuickActionsBarV2,
  SectionRenderer,
  StrengthNextCard,
  WeeklyStatsCardV2,
  WeeklyStreakCard,
} from './home/components';
import {
  BottomSheet,
  type BottomSheetOption,
  DraftsReminderModal,
  FadeInView,
  Loading,
  ScreenContainer,
} from '../../components';
import { UnsyncedActivitiesBanner } from '../../components';

type Props = BottomTabScreenProps<MainTabParamList, 'Home'>;

/**
 * DynamicHomeScreen - Config-driven Home screen implementation.
 *
 * This screen renders based entirely on backend configuration from /home/config.
 * Mobile does NOT contain any business logic or decision-making about:
 * - Which sections to show
 * - What the primary CTA should be
 * - Section ordering or prioritization
 *
 * The only responsibilities of this component are:
 * 1. Fetch config from backend
 * 2. Fetch data for sections
 * 3. Render exactly what the backend returns
 * 4. Handle navigation when users tap CTAs
 * 5. Track analytics events
 */
export function DynamicHomeScreen({ navigation }: Props) {
  const { user, isAuthenticated } = useAuth();
  // Home had no competition line at all — seventeen section types and not one
  // about where the athlete stands. This is the single one, and it stays quiet
  // unless something actually changed.
  const { stats: pointStats } = usePointStats();
  const rankDeltas = useRankDelta(isAuthenticated ? pointStats : null);
  const { badges } = useRewards();
  const { t, i18n } = useTranslation();
  const { isTracking } = useLiveActivityStatus();
  const openRecording = useCallback(() => navigation.navigate('Record'), [navigation]);
  const { unreadCount, refresh: refreshNotifications } = useNotifications();
  const weeklyStreakData = useWeeklyStreak();
  const trainingReminders = useTrainingReminders();
  const [plannedTrainingDays, setPlannedTrainingDays] = useState<number[]>([]);

  // Listen for notification refresh events
  useRefreshOn('notifications', refreshNotifications);

  // Reload training reminders when TrainingRemindersScreen emits refresh (on goBack)
  useRefreshOn('training', trainingReminders.reload);

  // Fetch planned training days from current program's active week
  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      try {
        const program = await api.getCurrentProgram();
        const activities = program?.current_week?.activities;
        if (activities && activities.length > 0) {
          // day_of_week: 1=Monday(0 in our array), 7=Sunday(6)
          const days = [...new Set(activities.map((a) => a.day_of_week - 1))];
          setPlannedTrainingDays(days);
        } else {
          setPlannedTrainingDays([]);
        }
      } catch {
        // No program or error — no markers
      }
    })();
  }, [isAuthenticated]);

  // Calculate padding to prevent content from being hidden under floating tab bar
  // Home carries an extra gap: its last section is a card, not a list row.
  const scrollPaddingBottom = useTabBarPadding(spacing.lg);

  // Config from /home/config endpoint
  const {
    config,
    meta,
    loading: configLoading,
    sortedSections,
    refetch: refetchConfig,
  } = useHomeConfig();

  // Data for sections from /home endpoint
  const {
    refetch: refetchData,
    upcomingEvents,
    liveEvents,
  } = useHomeData({
    language: (i18n.language || 'en') as 'en' | 'pl',
    perPage: 15,
    includeActivities: true,
    includeUpcoming: true,
    enableAutoRefresh: true,
  });

  // Strength card and "Friends today" (design "Racefy v2" → Home).
  const { next: nextStrength, refetch: refetchNextStrength } =
    useNextWorkoutSession(isAuthenticated);
  const friendsToday = useFriendsToday(isAuthenticated);
  const refetchFriendsToday = friendsToday.refetch;
  const {
    start: startStrength,
    busyWorkoutId: startingStrengthId,
    startFree: startFreeStrength,
  } = useStartWorkoutSession((sessionId) =>
    navigation.getParent()?.navigate('WorkoutSession', { sessionId }),
  );

  const [refreshing, setRefreshing] = useState(false);
  const [availableTips, setAvailableTips] = useState<TrainingTip[]>([]);

  // Drafts reminder modal — once per app session
  const [showDraftsModal, setShowDraftsModal] = useState(false);
  const [reminderDrafts, setReminderDrafts] = useState<import('../../types/api').DraftPost[]>([]);
  const draftsReminderShown = useRef(false);

  // Get greeting based on time of day
  const getGreeting = useCallback(() => {
    const hour = new Date().getHours();
    if (hour >= 21 || hour < 5) return t('home.greeting.night');
    if (hour >= 17) return t('home.greeting.evening');
    if (hour >= 12) return t('home.greeting.afternoon');
    return t('home.greeting.morning');
  }, [t]);

  // Update analytics meta when config changes
  useEffect(() => {
    homeAnalytics.setMeta(meta);
  }, [meta]);

  // Emit home_loaded analytics event when config loads
  useEffect(() => {
    if (config && sortedSections.length > 0) {
      const sectionTypes = sortedSections.map((s) => s.type);
      homeAnalytics.homeLoaded(sectionTypes);
    }
  }, [config, sortedSections]);

  const loadAvailableTips = useCallback(async () => {
    if (!isAuthenticated) {
      setAvailableTips([]);
      return;
    }

    try {
      const tips = await api.getAvailableTips();
      setAvailableTips(tips);
    } catch {
      // Silently fail - tips are optional feature
      setAvailableTips([]);
    }
  }, [isAuthenticated]);

  const handleTipMarkHelpful = useCallback(async (tipId: number, helpful: boolean) => {
    try {
      await api.markTipHelpful(tipId, helpful);
      // Remove the tip from the list so the next one shows (or card disappears)
      setAvailableTips((prev) => prev.filter((t) => t.id !== tipId));
    } catch {
      // Silently fail
    }
  }, []);

  // Register tip delivery when a new tip appears (fire-and-forget)
  useEffect(() => {
    const tip = availableTips[0];
    if (!tip) return;
    api.getTip(tip.id).catch(() => {
      // Ignore errors (403 = already delivered, network issues, etc.)
    });
  }, [availableTips[0]?.id]);

  // Reload tips when screen comes back into focus (e.g. after returning from TipDetail)
  useFocusEffect(
    useCallback(() => {
      loadAvailableTips();
    }, [loadAvailableTips]),
  );

  // Check for pending drafts once per session
  useEffect(() => {
    if (!isAuthenticated || draftsReminderShown.current) return;

    const checkDrafts = async () => {
      try {
        const response = await api.getDrafts({ page: 1, per_page: 5 });
        logger.debug('general', 'Drafts reminder check', { count: response.data.length });
        if (response.data.length > 0) {
          setReminderDrafts(response.data);
          setShowDraftsModal(true);
          draftsReminderShown.current = true;
        }
      } catch (err) {
        logger.debug('general', 'Failed to check drafts for reminder', { error: err });
      }
    };

    checkDrafts();
  }, [isAuthenticated]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      refetchConfig(),
      refetchData(),
      loadAvailableTips(),
      refetchNextStrength(),
      refetchFriendsToday(),
    ]);
    setRefreshing(false);
  }, [refetchConfig, refetchData, loadAvailableTips, refetchNextStrength, refetchFriendsToday]);

  // Navigation helpers
  const navigateToAuth = useCallback(
    (screen: 'Login' | 'Register') => {
      navigation.getParent()?.navigate('Auth', { screen });
    },
    [navigation],
  );

  const [isStartActionsSheetVisible, setIsStartActionsSheetVisible] = useState(false);

  // Find rich training-session data for the primary CTA (if backend returned it).
  const todaysSession = useMemo(
    () => sortedSections.find((s) => s.type === 'todays_training_session'),
    [sortedSections],
  );

  const primaryCtaWeather = useMemo(
    () => getSectionWeather(sortedSections.find((s) => s.type === 'weather_insight')),
    [sortedSections],
  );

  // Hide the section from the generic SectionRenderer — it's rendered as part
  // of the primary CTA hero instead.
  const renderableSections = useMemo<HomeSection[]>(
    () => sortedSections.filter((s) => s.type !== 'todays_training_session'),
    [sortedSections],
  );

  const primaryCtaHero = useMemo(() => {
    if (!todaysSession) return undefined;
    return {
      label: todaysSession.label,
      title: todaysSession.title,
      message: todaysSession.message,
      cta: todaysSession.cta,
      action: todaysSession.action,
      meta: todaysSession.meta as TodaysTrainingSessionMeta | undefined,
    };
  }, [todaysSession]);

  const handlePrimaryCtaPress = useCallback(
    (action: HomeCtaAction | string) => {
      // Short press always goes straight to the activity recording screen.
      // The long press exposes the richer choice (start / trainings / import).
      if (config) {
        homeAnalytics.primaryCtaClicked(
          (action as HomeCtaAction) ?? config.primary_cta.action,
          config.primary_cta.label,
        );
      }
      const planned = todaysSession?.action;
      const weekId = planned?.payload?.training_week_id;
      const sessionOrder = planned?.payload?.session_order;
      if (planned?.type === 'start_planned_training' && weekId && sessionOrder) {
        navigation.navigate('Record', { preselectedSession: { weekId, sessionOrder } });
        return;
      }
      navigation.navigate('Record');
    },
    [config, navigation, todaysSession],
  );

  const handlePrimaryCtaLongPress = useCallback(() => {
    setIsStartActionsSheetVisible(true);
  }, []);

  // Handle section CTA press - deep link when the backend gave us one,
  // otherwise fall back to a per-type destination.
  const handleSectionCtaPress = useCallback(
    async (section: HomeSection) => {
      homeAnalytics.sectionCtaClicked(section.type, section.cta || 'tap');

      // `action` carries the ids (training week, goal, program) that the
      // section type alone cannot express - prefer it whenever it is present.
      if (section.action?.type) {
        const handled = await executeCtaActionFromTab(
          navigation,
          section.action.type,
          section.action.payload,
        );
        if (handled) {
          if (section.action.type === 'resume_training') {
            // Side-effectful action - the config it was based on is now stale.
            await refetchConfig();
          }
          return;
        }
      }

      // Navigate based on section type
      switch (section.type) {
        case 'live_activity':
          // People training right now — that is the broadcasts screen, not the
          // feed, which lists activities that are already over.
          navigation.getParent()?.navigate('LiveBroadcasts');
          break;
        case 'last_activity_summary':
          // Navigate to activity detail or activities list
          navigation.navigate('Profile');
          break;
        case 'weekly_insight':
          navigation.navigate('Profile');
          break;
        case 'motivation_banner':
          navigation.navigate('Record');
          break;
        case 'weather_insight':
          // Could open weather details or just start activity
          navigation.navigate('Record');
          break;
        default:
          break;
      }
    },
    [navigation, refetchConfig],
  );

  // Quick actions callbacks
  const handleStartTraining = useCallback(() => {
    navigation.navigate('Record');
  }, [navigation]);

  const handleCreatePost = useCallback(() => {
    navigation.getParent()?.navigate('PostForm', {});
  }, [navigation]);

  const handleFindEvents = useCallback(() => {
    navigation.navigate('Events');
  }, [navigation]);

  const handleStatsDetails = useCallback(() => {
    navigation.navigate('Profile', { initialTab: 'stats' });
  }, [navigation]);

  // Section callbacks - memoized to prevent re-renders
  const sectionCallbacks = useMemo(
    () => ({
      onEventPress: (eventId: number) => {
        navigation.getParent()?.navigate('EventDetail', { eventId });
      },
      onActivityPress: (activityId: number) => {
        navigation.getParent()?.navigate('ActivityDetail', { activityId });
      },
      onSignIn: () => navigateToAuth('Login'),
      onSignUp: () => navigateToAuth('Register'),
      onStartActivity: handleStartTraining,
      onCreatePost: handleCreatePost,
      onFindEvents: handleFindEvents,
      onSectionCtaPress: handleSectionCtaPress,
    }),
    [
      navigation,
      navigateToAuth,
      handleSectionCtaPress,
      handleStartTraining,
      handleCreatePost,
      handleFindEvents,
    ],
  );

  // Section data - memoized to prevent re-renders
  const sectionData = useMemo(
    () => ({
      upcomingEvents,
    }),
    [upcomingEvents],
  );

  const isLoading = configLoading && !config;

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: scrollPaddingBottom }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Unsynced activities banner - shows when failed finishes are queued. */}
        <UnsyncedActivitiesBanner
          onPress={() => navigation.getParent()?.navigate('UnsyncedActivities')}
        />

        {/* Live Activity Banner - no animation, shows when recording */}
        <LiveActivityBanner onPress={openRecording} />

        {/* Header - with staggered fade-in */}
        <FadeInView delay={50}>
          <HomeHeader
            userName={user?.name}
            userAvatar={user?.avatar}
            userAvatarVariants={user?.avatar_variants}
            greeting={getGreeting()}
            isAuthenticated={isAuthenticated}
            unreadCount={unreadCount}
            userTier={user?.subscription?.tier}
            onNotificationPress={() => {
              navigation.getParent()?.navigate('Notifications');
            }}
            onAvatarPress={() => {
              navigation.navigate('Profile');
            }}
          />
        </FadeInView>

        {/* Loading State */}
        {isLoading && <Loading />}

        {/* Primary CTA - prominent "Start Training" button (hidden when recording) */}
        {!isTracking && (
          <FadeInView delay={120}>
            {config?.primary_cta && (
              <PrimaryCTA
                cta={config.primary_cta}
                hero={primaryCtaHero}
                weather={primaryCtaWeather}
                onPress={handlePrimaryCtaPress}
                onLongPress={handlePrimaryCtaLongPress}
              />
            )}
          </FadeInView>
        )}

        {/* An open strength session follows the athlete around the app, the
            same way a running activity does — otherwise leaving the session
            screen to check a message means losing the way back to it. */}
        {isAuthenticated && <ResumeSessionBanner />}

        {/* Strength — the gym counterpart to the hero above */}
        {isAuthenticated && nextStrength && (
          <FadeInView delay={160}>
            <StrengthNextCard
              next={nextStrength}
              busyWorkoutId={startingStrengthId}
              onStart={(workoutId, date) => void startStrength(workoutId, date)}
              onOpenPlan={(planId) =>
                navigation.getParent()?.navigate('WorkoutPlanDetail', { planId })
              }
              onOpenPlans={() => navigation.getParent()?.navigate('WorkoutPlans')}
            />
          </FadeInView>
        )}

        {/* Weekly Streak - authenticated users only */}
        {isAuthenticated && !weeklyStreakData.isLoading && (
          <FadeInView delay={200}>
            <WeeklyStreakCard
              activeDays={weeklyStreakData.weekActivity}
              todayIndex={weeklyStreakData.todayIndex}
              goalDays={weeklyStreakData.goalDays}
              completedDays={weeklyStreakData.completedDays}
              trainingDays={trainingReminders.enabled ? trainingReminders.days : undefined}
              plannedTrainingDays={plannedTrainingDays.length > 0 ? plannedTrainingDays : undefined}
              onToggleTrainingDay={
                trainingReminders.enabled ? trainingReminders.toggleDay : undefined
              }
              onSettingsPress={() => navigation.getParent()?.navigate('TrainingReminders')}
            />
          </FadeInView>
        )}

        {/* Weekly Stats - authenticated users only */}
        {isAuthenticated && (
          <FadeInView delay={300}>
            <WeeklyStatsCardV2 onPress={handleStatsDetails} />
          </FadeInView>
        )}

        {/* Training Tips - collapsible, shown when available */}
        {isAuthenticated && availableTips.length > 0 && (
          <FadeInView delay={400}>
            <CollapsibleTipCard
              tip={availableTips[0]}
              defaultExpanded={false}
              onPress={() => {
                navigation.getParent()?.navigate('TipDetail', { tipId: availableTips[0].id });
              }}
              onMarkHelpful={(helpful) => handleTipMarkHelpful(availableTips[0].id, helpful)}
            />
          </FadeInView>
        )}

        {/* Quick Actions - authenticated users only */}
        {isAuthenticated && (
          <FadeInView delay={480}>
            <QuickActionsBarV2 onCreatePost={handleCreatePost} onFindEvents={handleFindEvents} />
          </FadeInView>
        )}

        {isAuthenticated && (
          <FadeInView delay={500}>
            <CompetitionStandingSection
              stats={pointStats}
              weeklyDelta={rankDeltas.weekly ?? null}
              newBadges={badges.filter((b) => b.is_new)}
              onOpenLeaderboard={() => navigation.getParent()?.navigate('Leaderboard')}
              onOpenRewards={() => navigation.getParent()?.navigate('Rewards')}
            />
          </FadeInView>
        )}

        {/* Live Events - compact card */}
        {liveEvents.length > 0 && (
          <FadeInView delay={540}>
            <LiveEventsCard
              events={liveEvents}
              onPress={(eventId) => {
                navigation.getParent()?.navigate('EventDetail', { eventId });
              }}
            />
          </FadeInView>
        )}

        {/* Sections - rendered based on config, sorted by priority.
            todays_training_session is excluded — it powers the primary CTA hero. */}
        {!isLoading && renderableSections.length > 0 && (
          <FadeInView delay={560}>
            <SectionRenderer
              sections={renderableSections}
              data={sectionData}
              callbacks={sectionCallbacks}
              isAuthenticated={isAuthenticated}
            />
          </FadeInView>
        )}

        {isAuthenticated && (
          <FadeInView delay={600}>
            <FriendsTodayCard
              rows={friendsToday.rows}
              friendsCount={friendsToday.friendsCount}
              onOpenActivity={(activityId) =>
                navigation.getParent()?.navigate('ActivityDetail', { activityId })
              }
              onOpenFeed={() => navigation.navigate('Feed')}
            />
          </FadeInView>
        )}
      </ScrollView>

      <BottomSheet
        visible={isStartActionsSheetVisible}
        onClose={() => setIsStartActionsSheetVisible(false)}
        title={t('home.startActions.title')}
        options={
          [
            {
              id: 'start',
              icon: 'play-circle',
              title: t('home.startActions.start'),
              description: t('home.startActions.startDesc'),
              onPress: () => navigation.navigate('Record'),
            },
            {
              id: 'strength',
              icon: 'barbell-outline',
              title: t('home.startActions.strength'),
              description: t('home.startActions.strengthDesc'),
              onPress: () => void startFreeStrength(),
            },
            {
              id: 'trainings',
              icon: 'list-circle-outline',
              title: t('home.startActions.trainings'),
              description: t('home.startActions.trainingsDesc'),
              onPress: () => navigation.getParent()?.navigate('TrainingWeeksList'),
            },
            {
              id: 'import',
              icon: 'cloud-upload-outline',
              title: t('home.startActions.import'),
              description: t('home.startActions.importDesc'),
              onPress: () => navigation.getParent()?.navigate('GpxImport'),
            },
          ] as BottomSheetOption[]
        }
      />

      {isAuthenticated && (
        <DraftsReminderModal
          visible={showDraftsModal}
          onClose={() => setShowDraftsModal(false)}
          drafts={reminderDrafts}
          onPublish={async (postId, visibility) => {
            // The activity rules who sees an activity post (and syncs the post),
            // so a changed visibility goes onto the activity first.
            const activity = reminderDrafts.find((d) => d.id === postId)?.activity;
            if (activity && activity.visibility !== visibility) {
              await api.updateActivity(activity.id, { visibility });
            }
            await api.updatePost(postId, { status: 'published', visibility });
            // Functional update: "Publish all" calls this several times in a row.
            setReminderDrafts((prev) => {
              const remaining = prev.filter((d) => d.id !== postId);
              if (remaining.length === 0) setShowDraftsModal(false);
              return remaining;
            });
          }}
          onEdit={(draft) => {
            navigation.getParent()?.navigate('PostForm', { postId: draft.id });
          }}
          onViewAll={() => {
            navigation.navigate('Profile', { initialTab: 'drafts' });
          }}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.lg,
    // paddingBottom calculated dynamically in component to account for tab bar + safe area
  },
});
