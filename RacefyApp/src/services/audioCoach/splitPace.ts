/**
 * The pace the coach announces at a km threshold: the split of the interval
 * just finished, in moving time.
 *
 * Both announcement paths (the foreground hook and the background GPS task)
 * read it from the same place — the SQLite point log — so "Kilometr 3, tempo
 * 5:30" means the same thing whichever of them speaks. Before
 * this, the foreground spoke the smoothed instantaneous pace and the
 * background the average since its own start time, which a pause (and, on
 * iOS, every screen lock) reset — hence splits of "0 minutes 5 seconds".
 *
 * A pause is simply a hole in the point log: GPS is stopped, no points land.
 * Any hop between consecutive points longer than the GPS-gap threshold is
 * therefore treated as not-moving and left out, the same rule the tracker
 * uses for segment breaks.
 */
import { GPS_GAP_THRESHOLD_MS } from '../../constants/tracking';
import * as trackingDb from '../trackingDb';

interface SplitSample {
  /** ISO 8601 */
  ts: string;
  cumDist?: number;
}

/** A split must be measured over nearly all of its distance to be announced as one. */
const MIN_SPLIT_COVERAGE = 0.9;

interface LogRow {
  t: number;
  /** As stored. */
  raw: number;
  /** Repaired: never decreases along the log. */
  m: number;
}

/**
 * The log in time order with a distance that never steps back.
 *
 * Until 1.39.2 Android logged every fix twice while the app was open — the
 * foreground with its own running total, the background task with "last row plus
 * my hop" — so the background rows run ahead of the real distance. Of two rows
 * with one timestamp the smaller distance is the real one, and a row that is
 * ahead of a later one is pulled back to it.
 */
function repairLog(points: SplitSample[]): LogRow[] {
  const byTime = new Map<number, number>();
  for (const p of points) {
    const t = Date.parse(p.ts);
    if (p.cumDist == null || !Number.isFinite(t)) continue;
    const seen = byTime.get(t);
    byTime.set(t, seen == null ? p.cumDist : Math.min(seen, p.cumDist));
  }
  const rows = [...byTime]
    .sort((a, b) => a[0] - b[0])
    .map(([t, raw]): LogRow => ({ t, raw, m: raw }));
  for (let i = rows.length - 2; i >= 0; i--) {
    rows[i].m = Math.min(rows[i].m, rows[i + 1].m);
  }
  return rows;
}

/** Moving time and distance inside [fromM, toM]. */
function measure(
  points: SplitSample[],
  fromM: number,
  toM: number,
  gapMs: number,
): { movingMs: number; distM: number } {
  const rows = repairLog(points);
  let movingMs = 0;
  let distM = 0;

  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1];
    const b = rows[i];
    const dt = b.t - a.t;
    // A hole longer than the gap threshold is a pause or a lost signal, not
    // running — the distance across it (if any) is not timed either.
    if (dt > gapMs) continue;

    const dd = b.m - a.m;
    if (dd > 0) {
      // Clip the first and last hop to the split: their outer points lie beyond it.
      const clippedDd = Math.max(0, Math.min(b.m, toM) - Math.max(a.m, fromM));
      movingMs += dt * (clippedDd / dd);
      distM += clippedDd;
    } else if ((a.raw !== a.m || b.raw !== b.m) && a.m >= fromM && a.m < toM) {
      // Flat only because the log was repaired: the athlete was moving.
      movingMs += dt;
    }
  }
  return { movingMs, distM };
}

function toPace({ movingMs, distM }: { movingMs: number; distM: number }): number | null {
  if (distM <= 0 || movingMs <= 0) return null;
  const minPerKm = movingMs / 60000 / (distM / 1000);
  // Same sanity window as the live pace display: 1:00–30:00 /km.
  return minPerKm < 1 || minPerKm > 30 ? null : minPerKm;
}

/**
 * Moving-time pace (min/km) over [fromM, toM] from a point list, or null when
 * the points do not cover enough of the interval to call it that split.
 */
export function splitPaceFromPoints(
  points: SplitSample[],
  fromM: number,
  toM: number,
  gapMs: number = GPS_GAP_THRESHOLD_MS,
): number | null {
  const span = toM - fromM;
  const measured = measure(points, fromM, toM, gapMs);
  if (span <= 0 || measured.distM < span * MIN_SPLIT_COVERAGE) return null;
  return toPace(measured);
}

/** Average pace in motion over the whole log. */
export function movingPaceFromPoints(
  points: SplitSample[],
  gapMs: number = GPS_GAP_THRESHOLD_MS,
): number | null {
  return toPace(measure(points, 0, Number.POSITIVE_INFINITY, gapMs));
}

/**
 * Split pace for [fromKm, toKm] of the recording behind `serverActivityId`
 * (null = whichever session is active — the background task's view). Null when
 * there is no point log (web) or it does not cover the interval.
 */
export function getSplitPaceMinPerKm(
  serverActivityId: number | null,
  fromKm: number,
  toKm: number,
): number | null {
  try {
    const session = trackingDb.resolveRecordingSession(serverActivityId);
    if (!session) return null;
    const points = trackingDb.getPointsInDistanceRange(
      session.clientActivityId,
      fromKm * 1000,
      toKm * 1000,
    );
    return splitPaceFromPoints(points, fromKm * 1000, toKm * 1000);
  } catch {
    return null;
  }
}

/** Average moving pace of the whole recording — what is announced when a split is not available. */
export function getAverageMovingPaceMinPerKm(serverActivityId: number | null): number | null {
  try {
    const session = trackingDb.resolveRecordingSession(serverActivityId);
    return session ? movingPaceFromPoints(trackingDb.getAllPoints(session.clientActivityId)) : null;
  } catch {
    return null;
  }
}
