import { hasStrengthSession } from '../components/strength/strengthSession';
import type { StrengthSessionSummary } from '../types/api';

/**
 * How long a missing map is treated as "still being generated". The API draws it
 * in a queued job; past this window it has failed or is switched off, and the
 * card goes back to showing no map rather than promising one.
 */
const PENDING_WINDOW_MS = 60 * 60 * 1000;

interface RouteImages {
  route_map_url?: string | null;
  route_preview_url?: string | null;
  route_svg?: string | null;
}

interface PendingMapCandidate extends RouteImages {
  has_gps_track?: boolean;
  ended_at?: string | null;
  created_at?: string | null;
  gps_track?: RouteImages | null;
  strength_session?: StrengthSessionSummary | null;
}

const hasImage = (source: RouteImages | null | undefined) =>
  !!(source?.route_map_url || source?.route_preview_url || source?.route_svg);

/** The activity has a GPS track, but the API has not drawn any picture of it yet. */
export function isRouteMapPending(
  activity: PendingMapCandidate | null | undefined,
  now: number = Date.now(),
): boolean {
  if (!activity?.has_gps_track || hasStrengthSession(activity.strength_session)) return false;
  if (hasImage(activity) || hasImage(activity.gps_track)) return false;

  // `created_at` is the later one for a recording synced hours after it ended.
  const times = [activity.ended_at, activity.created_at]
    .map((value) => (value ? Date.parse(value) : NaN))
    .filter((time) => !Number.isNaN(time));

  return times.length > 0 && now - Math.max(...times) < PENDING_WINDOW_MS;
}
