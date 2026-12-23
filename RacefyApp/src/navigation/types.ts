import type { NavigatorScreenParams } from '@react-navigation/native';
import type { Conversation, ConversationParticipant, Event, PlanWarning } from '../types/api';
import type { LegalDocumentType } from '../types/legal';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: { token: string; email: string };
  LegalDocuments: { documentType?: LegalDocumentType };
};

export type MainTabParamList = {
  Home: undefined;
  Feed: undefined;
  // `preselectedRouteId`: arriving from the route library / route detail with
  // "Start activity" — the route becomes the shadow track and picks the sport.
  // `preselectedSession`: arriving from today's plan on Home; presets sport and goal.
  Record:
    | {
        preselectedEvent?: Event;
        preselectedRouteId?: number;
        preselectedSession?: { weekId: number; sessionOrder: number };
      }
    | undefined;
  Events: { initialFilter?: 'all' | 'upcoming' | 'ongoing' | 'completed' } | undefined;
  Profile: { initialTab?: 'posts' | 'drafts' | 'stats' | 'activities' | 'events' } | undefined;
};

export type RootStackParamList = {
  Landing: undefined;
  Main: NavigatorScreenParams<MainTabParamList>;
  Auth: NavigatorScreenParams<AuthStackParamList>;
  ConsentModal: undefined;
  LegalDocuments: { documentType?: LegalDocumentType };
  PostDetail: { postId: number; focusComments?: boolean };
  EventDetail: { eventId: number };
  EventInvitation: { invitationId: number };
  RaceDetail: { slug: string; editionId?: number };
  ActivityDetail: { activityId: number };
  ActivityShare: {
    activityId: number;
    hasGpsTrack?: boolean;
    photos?: import('../types/api').Photo[];
  };
  UserProfile: { username: string };
  Settings: undefined;
  BlockedUsers: undefined;
  PrivacyZones: undefined;
  EditProfile: undefined;
  ImpersonateUser: undefined;
  Notifications: undefined;
  ConversationsList: undefined;
  Chat: {
    conversationId: number;
    participant?: ConversationParticipant;
    conversation?: Conversation;
  };
  Messages: { conversationId?: number };
  EventForm: { eventId?: number };
  EventCommentarySettings: { eventId: number };
  EventCommentary: { eventId: number };
  EventLive: { eventId: number };
  EventResults: { eventId: number };
  PostForm: { postId?: number };
  ActivityForm: { activityId?: number };
  GpxImport: undefined;
  UnsyncedActivities: undefined;
  Paywall: { feature?: string } | undefined;
  Leaderboard: undefined;
  PointHistory: undefined;
  Rewards: undefined;
  Insights: undefined;
  // Live broadcasting
  LiveBroadcasts: undefined;
  LiveSpectator: { activityId: number; shareToken?: string };
  // Training Plans
  TrainingCalibration: undefined;
  // No ProgramLoading route: /training/programs/initialize is synchronous,
  // so there is no generation status to poll while a spinner shows.
  TrainingWeeksList: { warnings?: PlanWarning[] } | undefined;
  TrainingWeekDetail: { weekId: number };
  TipDetail: { tipId: number };
  WeekFeedback: { weekId: number };
  // Strength workout plans
  WorkoutPlans: undefined;
  WorkoutPlanDetail: { planId: number };
  WorkoutPlanForm: { planId?: number } | undefined;
  WorkoutPlanImport: undefined;
  WorkoutForm: { planId: number; workoutId?: number };
  WorkoutDetail: { planId: number; workoutId: number };
  WorkoutExerciseForm: { planId: number; workoutId: number; workoutExerciseId?: number };
  ExerciseLibrary: undefined;
  ExerciseForm:
    | {
        exerciseId?: number;
        /** Prefills the name of a new exercise (typed in the picker). */
        name?: string;
        /** Creating from an open session: go back to it and add the new exercise there. */
        addToSessionId?: number;
      }
    | undefined;
  WorkoutSchedule: { planId: number };
  WorkoutSession: {
    sessionId: number;
    /** Set by ExerciseForm after creating an exercise from this session: add it now. */
    addExerciseId?: number;
  };
  // Training Reminders
  TrainingReminders: undefined;
  // Teams
  TeamsList: undefined;
  TeamDetail: { slug: string; initialTab?: 'members' | 'stats' | 'events' | 'activities' };
  /** `slug` = edit that team; none = create. */
  TeamForm: { slug?: string };
  InviteMember: { teamId: number };
  TeamsLeaderboard: undefined;
  // Feedback
  FeedbackList: undefined;
  FeedbackForm: undefined;
  FeedbackDetail: { feedbackId: number };
  // AI Activity Reports
  AiActivityReports: undefined;
  AiActivityReportDetail: { reportId: number };
  // Training Goals
  Goals: undefined;
  GoalDetail: { goalId: number };
  GoalForm: { goalId?: number };
  // Routes
  RouteLibrary: { selectMode?: boolean } | undefined;
  RouteDetail: { routeId: number };
  RoutePlanner: undefined;
};

declare global {
  namespace ReactNavigation {
    // Must stay an interface: React Navigation merges into it.
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
