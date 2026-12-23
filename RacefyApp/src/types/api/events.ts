import type { CommentaryLanguage, CommentaryStyle } from './commentary';
import type { ImageVariants, Photo, Video } from './media';
import type { Post } from './posts';
import type { PlannedRoute } from './routes';
import type { SportType } from './sports';
import type { EventTeam } from './teams';
import type { User } from './user';

// ============ EVENTS ============

export type EventRankingMode = 'fastest_time' | 'most_distance' | 'most_elevation' | 'first_finish';
export type RankingModeOption = { description?: string; value: EventRankingMode; name: string };
export type EventTeamScoring = 'sum' | 'average' | 'best_n';
export type EventVisibility = 'public' | 'followers' | 'private';

export interface AiFeaturesResponse {
  ai_features_enabled: boolean;
  ai_commentary_enabled: boolean;
}

// Registration eligibility reason codes
type RegistrationEligibilityReason =
  | 'event_completed'
  | 'event_cancelled'
  | 'event_not_upcoming'
  | 'too_close_to_event'
  | 'registration_not_opened'
  | 'registration_closed';

// Registration eligibility information
export interface RegistrationEligibility {
  can_register: boolean;
  reason: RegistrationEligibilityReason | null;
  opens_at: string | null;
  closes_at: string | null;
}

export interface EventPointRewards {
  first_place?: number;
  second_place?: number;
  third_place?: number;
  finisher?: number;
}

export interface Event {
  id: number;
  created_by: number;
  post_id: number;
  sport_type_id: number;
  slug?: string;
  slug_expires_at?: string;
  friendly_url?: string;
  location_name: string;
  /** [lng, lat]; null when the event has no location (the API maps 0/0 to null). */
  coordinates?: [number, number] | null;
  starts_at: string;
  ends_at: string;
  /** IANA zone the event happens in; the times above are still UTC instants (time zone plan F2). */
  timezone: string;
  registration_opens_at: string | null;
  registration_closes_at: string | null;
  max_participants: number | null;
  participants_count: number;
  available_spots: number | null;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'all_levels';
  distance: number | null;
  entry_fee: number | null;
  visibility?: EventVisibility;
  cover_image: string | null;
  cover_image_url: string | null;
  accent_color?: string | null;
  // Ranking mode
  ranking_mode?: EventRankingMode;
  target_distance?: number;
  target_elevation?: number;
  time_limit?: number;
  results_finalized?: boolean;
  auto_finalize_results?: boolean;
  // Team event
  is_team_event?: boolean;
  team_size_min?: number;
  team_size_max?: number;
  team_scoring?: EventTeamScoring;
  // AI Commentary settings
  ai_commentary_enabled?: boolean;
  ai_commentary_style?: CommentaryStyle;
  ai_commentary_languages?: CommentaryLanguage[];
  ai_commentary_interval_minutes?: number;
  ai_commentary_token_limit?: number | null;
  ai_commentary_auto_publish?: boolean;
  ai_commentary_force_participants?: boolean;
  ai_commentary_time_windows?: { start: string; end: string }[] | null;
  ai_commentary_days_of_week?: number[] | null;
  ai_commentary_pause_summary_enabled?: boolean;
  ai_commentary_active_now?: boolean;
  ai_commentary_next_window?: string | null;
  ai_commentary_last_paused_at?: string | null;
  ai_commentary_last_resumed_at?: string | null;
  // GPS Privacy (new in 2026-01)
  show_start_finish_points?: boolean; // Override GPS privacy for all participants
  start_finish_note?: string | null; // Explanation why markers are shown
  // Activity aggregation
  allow_multiple_activities?: boolean; // Allow multiple activities to be aggregated
  // false (default): only activities with a GPS track enter the results
  allow_manual_activities?: boolean;
  // Point rewards
  point_rewards?: EventPointRewards;
  // Route planning
  route_id?: number | null;
  route?: PlannedRoute | null;
  // Recurring series — absent / null for one-off events
  series_id?: number | null;
  /** 1-based edition number within the series. */
  occurrence_number?: number | null;
  /** Present when the API loaded the relation (index, show — not the PUT response). */
  series?: EventSeriesSummary | null;
  // Registration status
  is_registration_open?: boolean; // DEPRECATED: Use registration_eligibility instead
  is_full?: boolean;
  registration_eligibility?: RegistrationEligibility;
  // Sponsoring / prizes
  prizes?: EventPrize[];
  coupons?: EventCoupon[];
  sponsor?: EventSponsor | null;
  // Visual / content
  /** `thumb` 150 / `small` 320 / `medium` 640 / `large` 1024; AI covers also `mobile` 640×960. */
  cover_variants?: ImageVariants | null;
  /** Cover came from AI generation — show an "AI" badge. */
  cover_ai_generated?: boolean;
  has_custom_page?: boolean;
  custom_page_url?: string | null;
  videos?: Video[];
  gallery_photos?: Photo[];
  gallery_videos?: Video[];
  tagged_posts?: EventTaggedPost[];
  // Relations
  sport_type?: SportType;
  post?: Post;
  is_registered?: boolean;
  is_owner?: boolean;
  is_watching?: boolean;
  /** Embedded registration for the current viewer (bib number, status, notes). */
  user_registration?: EventRegistration | null;
  created_at?: string;
  updated_at?: string;
}

export interface EventPrize {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  prize_type: string;
  value_usd: number | null;
  place: number;
  affiliate_url: string | null;
}

export interface EventCoupon {
  id: number;
  title: string;
  description: string | null;
  discount_type: string;
  discount_value: number | null;
  currency: string | null;
  place: number;
  promoted_link: string | null;
  expires_at: string | null;
  /** True until the signed-in athlete is awarded this coupon (always true for guests). */
  code_locked?: boolean;
  /** The code — only for an athlete who was awarded the coupon; null otherwise. */
  code?: string | null;
}

export interface EventSponsor {
  name: string;
}

export interface EventTaggedPost {
  id: number;
  content: string | null;
  user: Pick<User, 'id' | 'name' | 'username'> & {
    avatar: string | null;
    avatar_variants?: ImageVariants | null;
  };
  photos: Photo[];
  videos: Video[];
  created_at: string;
}

export interface CreateEventRequest {
  // Required fields
  title: string;
  content: string;
  sport_type_id: number;
  location_name: string;
  starts_at: string;
  // Optional location
  latitude?: number;
  longitude?: number;
  // Optional timing
  ends_at?: string;
  registration_opens_at?: string;
  registration_closes_at?: string;
  /** The event's IANA zone; `Z` instants are kept, naive times are read in it. */
  timezone?: string;
  // Optional settings
  max_participants?: number;
  difficulty?: 'beginner' | 'intermediate' | 'advanced' | 'all_levels';
  distance?: number;
  entry_fee?: number;
  visibility?: EventVisibility;
  // Slug
  slug?: string;
  slug_expires_at?: string;
  // Ranking mode
  ranking_mode?: EventRankingMode;
  target_distance?: number;
  target_elevation?: number;
  time_limit?: number;
  // Team event
  is_team_event?: boolean;
  team_size_min?: number;
  team_size_max?: number;
  team_scoring?: EventTeamScoring;
  // AI Commentary settings
  ai_commentary_enabled?: boolean;
  ai_commentary_style?: CommentaryStyle;
  ai_commentary_languages?: CommentaryLanguage[];
  ai_commentary_interval_minutes?: number;
  ai_commentary_token_limit?: number | null;
  ai_commentary_auto_publish?: boolean;
  ai_commentary_force_participants?: boolean;
  ai_commentary_time_windows?: { start: string; end: string }[] | null;
  ai_commentary_days_of_week?: number[] | null;
  ai_commentary_pause_summary_enabled?: boolean;
  // GPS Privacy (new in 2026-01)
  show_start_finish_points?: boolean; // Override GPS privacy for all participants
  start_finish_note?: string; // Explanation why markers are shown (e.g., "Race starts at City Hall")
  // Activity aggregation
  allow_multiple_activities?: boolean;
  // Count activities without a GPS track (treadmill, typed in); default false
  allow_manual_activities?: boolean;
  // Auto-finalize results
  auto_finalize_results?: boolean;
  // Point rewards
  point_rewards?: EventPointRewards;
  // Route planning
  route_id?: number | null;
  /** Makes this event edition #1 of a series (Plus/Pro). `starts_at` must be a rule date. */
  recurrence?: RecurrenceInput;
}

export interface UpdateEventRequest {
  // Post fields (always allowed)
  title?: string;
  content?: string;
  visibility?: EventVisibility;
  // Event fields (restricted for ongoing/completed)
  sport_type_id?: number;
  location_name?: string;
  latitude?: number | null;
  longitude?: number | null;
  starts_at?: string;
  ends_at?: string;
  timezone?: string;
  registration_opens_at?: string | null;
  registration_closes_at?: string | null;
  max_participants?: number | null;
  status?: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  difficulty?: 'beginner' | 'intermediate' | 'advanced' | 'all_levels';
  distance?: number | null;
  entry_fee?: number | null;
  slug?: string;
  slug_expires_at?: string;
  // Ranking mode
  ranking_mode?: EventRankingMode;
  target_distance?: number;
  target_elevation?: number | null;
  time_limit?: number;
  // Team event
  is_team_event?: boolean;
  team_size_min?: number;
  team_size_max?: number;
  team_scoring?: EventTeamScoring;
  // AI Commentary settings
  ai_commentary_enabled?: boolean;
  ai_commentary_style?: CommentaryStyle;
  ai_commentary_languages?: CommentaryLanguage[];
  ai_commentary_interval_minutes?: number;
  ai_commentary_token_limit?: number | null;
  ai_commentary_auto_publish?: boolean;
  ai_commentary_force_participants?: boolean;
  ai_commentary_time_windows?: { start: string; end: string }[] | null;
  ai_commentary_days_of_week?: number[] | null;
  ai_commentary_pause_summary_enabled?: boolean;
  // GPS Privacy (new in 2026-01)
  show_start_finish_points?: boolean; // Override GPS privacy for all participants
  start_finish_note?: string; // Explanation why markers are shown (e.g., "Race starts at City Hall")
  // Activity aggregation
  allow_multiple_activities?: boolean;
  // Count activities without a GPS track (treadmill, typed in); default false
  allow_manual_activities?: boolean;
  // Auto-finalize results
  auto_finalize_results?: boolean;
  // Point rewards
  point_rewards?: EventPointRewards;
  // Route planning
  route_id?: number | null;
}

export interface EventRegistration {
  id: number;
  event_id: number;
  user_id: number;
  status: 'registered' | 'waitlisted' | 'cancelled' | 'attended';
  registration_number: number;
  notes: string | null;
  registered_at: string;
  event?: Event;
  user?: User;
}

// ============ EVENT STANDINGS (live) & RESULTS (finalized) ============

/**
 * Minimal user shape returned inside public event data (standings, DNF list).
 * A participant whose profile the viewer may not see is anonymised: `id`, `username`
 * and avatar are null and `is_anonymous` is true — never link to a profile then.
 */
export interface EventStandingUser {
  id: number | null;
  name: string;
  username: string | null;
  avatar?: string | null;
  avatar_url?: string | null;
  avatar_variants?: ImageVariants | null;
  is_anonymous?: true;
}

/**
 * One live-standings row. In single-activity mode `activity` carries the metrics;
 * in aggregated mode (`allow_multiple_activities`) the `total_*` fields are set and
 * `activity` is null. Use `normalizeStanding()` to read metrics uniformly.
 */
export interface EventStandingEntry {
  position: number;
  user: EventStandingUser;
  activity: {
    /** null for anonymised rows and non-public activities */
    id: number | null;
    distance: number | null;
    duration: number | null;
    elevation_gain: number | null;
    ended_at?: string | null;
    status?: string;
  } | null;
  is_finished: boolean;
  /** On course right now (an event activity in_progress / paused). */
  is_recording?: boolean;
  /**
   * The broadcast the viewer may watch (→ LiveSpectator) — only for a signed-in viewer
   * allowed by the athlete's live visibility; null for guests and anonymised rows.
   */
  live?: { activity_id: number } | null;
  // aggregated mode
  activities_count?: number;
  total_distance?: number | null;
  total_duration?: number | null;
  total_elevation_gain?: number | null;
}

export interface EventTeamStandingEntry {
  position: number;
  team: { id: number; name: string };
  members: EventStandingEntry[];
  total_distance: number | null;
  total_duration: number | null;
  total_elevation: number | null;
  finished_count: number;
  /** Members on course right now. */
  recording_count?: number;
}

export interface EventStandingsResponse {
  event_status: Event['status'];
  ranking_mode?: EventRankingMode;
  is_team_event: boolean;
  individual_standings: EventStandingEntry[];
  team_standings?: EventTeamStandingEntry[];
}

/** One finalized result row (EventResultResource). */
export interface EventResult {
  id: number;
  place: number;
  place_label: string;
  user?: User;
  team?: EventTeam;
  activity_id: number | null;
  duration: number | null;
  formatted_duration: string | null;
  distance: number | null;
  formatted_distance: string | null;
  elevation_gain: number | null;
  finished_at: string | null;
  is_team_result: boolean;
  activities_count: number;
  created_at: string | null;
}

/**
 * Why a participant has no place. The first three: a target missed (event over). The last three
 * (API 2026-11-05): the event does not count their activities at all — started outside the
 * event's dates, no GPS track (event with allow_manual_activities off), impossible distance/time.
 */
export type EventDnfReason =
  | 'target_distance'
  | 'target_elevation'
  | 'time_limit'
  | 'outside_window'
  | 'no_gps'
  | 'implausible';

/** A participant who completed the event activity but missed a target (GET /results). */
export interface EventDidNotFinishEntry {
  user: EventStandingUser;
  distance: number;
  duration: number;
  elevation_gain: number;
  activities_count: number;
  reason: EventDnfReason;
}

export interface EventViewerResultBadge {
  id: number;
  name: string;
  translation_key: string | null;
  icon: string | null;
  icon_url: string | null;
  rarity: string | null;
}

/**
 * The signed-in participant's own outcome ("Twój wynik"). `provisional` until the
 * results are finalized: the place comes from the live standings, `points_awarded`
 * is null and `badges` empty.
 */
export interface EventViewerResult {
  state: 'finished' | 'recording' | 'in_progress' | 'dnf' | 'not_started';
  provisional: boolean;
  place: number | null;
  participants_ranked: number | null;
  registration_number: number | null;
  team: { id: number; name: string; place: number | null } | null;
  metrics: {
    distance: number;
    duration: number;
    elevation_gain: number;
    activities_count: number;
  } | null;
  activity_id: number | null;
  /** Only for `dnf`. */
  reason: EventDnfReason | null;
  /** null while provisional */
  points_awarded: number | null;
  badges: EventViewerResultBadge[];
  is_personal_record: boolean;
}

export interface EventResultsResponse {
  results_finalized: boolean;
  ranking_mode?: EventRankingMode;
  is_team_event: boolean;
  individual_results: EventResult[];
  team_results: EventResult[];
  /** Empty while the event is still running. */
  did_not_finish?: EventDidNotFinishEntry[];
  /** null for guests and non-participants. */
  viewer_result?: EventViewerResult | null;
}

// ============ RESULT SHARE CARD (POST /events/{id}/result-share) ============

export type EventResultShareFormat = 'story' | 'square' | 'social';
export type EventResultShareBackground = 'route' | 'photo' | 'plain';

export interface EventResultShareRequest {
  format?: EventResultShareFormat;
  background?: EventResultShareBackground;
  /** Required with background = 'photo': one of the user's own photos. */
  photo_id?: number;
  show?: { place?: boolean; pace?: boolean; badges?: boolean; bib?: boolean };
}

export interface EventResultShare {
  /** JPEG URL */
  image: string;
  format: EventResultShareFormat;
  /** null when the event or the profile is not public — only the image then. */
  share_url: string | null;
  title: string;
  description: string;
}

export interface EventWatchStatus {
  is_watching: boolean;
  is_registered: boolean;
  can_watch: boolean;
}

export interface EventWatchResponse {
  message: string;
  is_watching: boolean;
}

// ============ EVENT STATS ============

export interface EventStats {
  organized: {
    total: number;
    completed: number;
    total_participants: number;
  };
  participated: {
    joined: number;
    completed: number;
    ongoing: number;
    upcoming: number;
  };
  results: {
    total_finishes: number;
    podiums: number;
    gold: number;
    silver: number;
    bronze: number;
    best_result: {
      place: number;
      place_label: string;
      event_slug: string;
      event_title: string;
    } | null;
  };
  activity_totals: {
    count: number;
    distance: number;
    duration: number;
    elevation_gain: number;
  };
}

// ============ EVENT OVERVIEW (global platform stats) ============

export interface EventStatusStats {
  event_count: number;
  total_participants: number;
  total_activities: number;
  total_distance: number; // meters
  total_elevation_gain: number; // meters
  total_duration: number; // seconds
}

export interface EventOverview {
  upcoming: EventStatusStats;
  ongoing: EventStatusStats;
  completed: EventStatusStats;
  totals: EventStatusStats;
}

// ============ EVENT POINTS BUDGET ============

/**
 * Request payload for POST /api/events/points-budget/preview.
 * All distances/elevations in meters. max_participants is integer.
 */
export interface EventPointsBudgetPreviewRequest {
  sport_type_id: number;
  distance?: number | null;
  elevation_gain?: number | null;
  target_distance?: number | null;
  target_elevation?: number | null;
  max_participants?: number | null;
  is_sponsored?: boolean;
  /**
   * Period challenge ("most km in November"): with all three the pool comes from
   * the event's length when there is no distance. Without them such an event
   * gets pool 0.
   */
  starts_at?: string;
  ends_at?: string;
  allow_multiple_activities?: boolean;
}

/**
 * Response from POST /api/events/points-budget/preview
 * and GET /api/events/{event}/points-budget.
 */
export interface EventPointsBudget {
  valid: boolean;
  pool: number;
  allocated: number;
  remaining: number;
  estimated_finishers: number;
  is_sponsored: boolean;
  /** Meters; for basis 'period' the reference distance. */
  effective_distance: number;
  effective_elevation: number;
  /** 'period' = pool from the event's length (period challenge). Older API: absent. */
  basis?: 'effort' | 'period';
  /** Days counted (max 31) when basis is 'period'. */
  period_days?: number | null;
}

// ============ EVENT SERIES (recurring events) ============

/** `recurrence` of POST /events. Not an RRULE — the API's own small rule object. */
export interface RecurrenceInput {
  frequency: 'weekly' | 'monthly';
  /** Every N weeks / months, 1-12. */
  interval?: number;
  /** 0 = Sunday … 6 = Saturday. */
  by_weekday?: number[];
  /** Monthly by weekday: 1-4, -1 = last. Needs exactly one `by_weekday`. */
  week_of_month?: 1 | 2 | 3 | 4 | -1;
  /** Monthly by date, 1-31 (clamped to short months). */
  day_of_month?: number;
  /** Y-m-d, inclusive. */
  until?: string;
  /** Total editions including the first, 2-520. */
  count?: number;
  skip_dates?: string[];
  /** IANA zone the rule is evaluated in — keeps the start time across DST. */
  timezone?: string;
  /** Omit to open registration as soon as an edition exists. */
  registration_opens_days_before?: number;
}

export type EventSeriesStatus = 'active' | 'paused' | 'ended';

/** Short form embedded in Event.series. */
export interface EventSeriesSummary {
  id: number;
  slug: string;
  title_pattern: string;
  status: EventSeriesStatus;
  frequency: 'weekly' | 'monthly';
  /** Localized, e.g. "Every Saturday at 10:00". */
  summary: string;
  next_occurrence_at: string | null;
}

// ============ AI EVENT COVERS ============
// /events/{id}/cover/ai — the event must exist. Each generation makes `variants`
// (2) previews asynchronously; poll it until completed / failed. Applying any
// preview is free and repeatable.

export type CoverGenerationStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type CoverGenerationError =
  | 'provider_error'
  | 'budget_exceeded'
  | 'ai_limit_reached'
  | 'disabled'
  | 'timeout'
  | 'storage_error';

export interface EventCoverPreview {
  id: number;
  url: string;
  width: number;
  height: number;
  /** Used as the cover at least once. */
  applied_at: string | null;
}

export interface EventCoverGeneration {
  id: number;
  status: CoverGenerationStatus;
  hint: string | null;
  /** Failed generations don't count towards the monthly quota. */
  error: CoverGenerationError | null;
  variants: number;
  created_at: string;
  completed_at: string | null;
  previews: EventCoverPreview[];
}

/** A preview the user generated for one of their other events — reusable for free. */
export interface EventCoverLibraryPreview {
  id: number;
  url: string;
  width: number;
  height: number;
  created_at: string;
  /** Null once that event is gone. */
  source_event: {
    id: number;
    title: string | null;
    sport_type: { id: number; name: string } | null;
  } | null;
}

export interface EventCoverQuota {
  used: number;
  /** -1 = unlimited, 0 = not on this plan. */
  limit: number;
  remaining: number | null;
}

export interface EventAiCovers {
  /** False when switched off by admin or no image provider is configured. */
  enabled: boolean;
  quota: EventCoverQuota;
  variants: number;
  /** Newest first, max 20. */
  generations: EventCoverGeneration[];
}

export interface ApplyEventCoverResponse {
  message: string;
  cover_image: string;
  cover_ai_generated: boolean;
  accent_color: string | null;
}

export type EventInvitationStatus =
  | 'pending'
  | 'requested'
  | 'approved'
  | 'accepted'
  | 'declined'
  | 'rejected'
  | 'expired'
  | 'revoked';

/**
 * An invitation as its invitee sees it. `event` is a preview that is readable even
 * when the event itself is hidden from them — never the place or the description.
 */
export interface EventInvitation {
  id: number;
  kind: 'direct' | 'needs_approval';
  status: EventInvitationStatus;
  event: {
    id: number;
    title: string | null;
    cover_image_url: string | null;
    starts_at: string | null;
    ends_at: string | null;
    sport_type: { id: number; name: string; slug: string } | null;
    organizer: { id: number; name: string; username: string; avatar: string | null } | null;
  };
}
