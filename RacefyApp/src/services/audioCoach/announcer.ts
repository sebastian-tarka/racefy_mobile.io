/**
 * The one place that decides whether a distance announcement is due, and says it.
 *
 * Two callers feed it: the recording screen's hook and the background GPS task.
 * Claiming a threshold is synchronous and in memory, so whichever asks first
 * speaks and the other stays quiet. Storage carries the same state to a headless
 * runtime the system starts without the interface; a caller that may have been
 * away reads it with `hydrateCoachProgress` before judging any distance.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AudioCoachSettings } from '../../types/audioCoach';
import { logger } from '../logger';
import { getAverageMovingPaceMinPerKm, getSplitPaceMinPerKm } from './splitPace';
import { buildAnnouncementText, buildMilestoneAnnouncement } from './templates';
import { speakText } from './tts';

const THRESHOLD_KEY = '@racefy:audioCoach:bgLastThreshold';
/** Milestones (km) the athlete has never reached and this activity has not announced. */
const MILESTONES_KEY = '@racefy:audioCoach:bgMilestones';

/** Last announced threshold; null = no state on record. */
let lastThresholdKm: number | null = null;
let milestonesKm: number[] = [];
/** Until storage has been read, nothing is claimed: another runtime may be ahead. */
let hydrated = false;
/** Lets a reset outrun a storage read that started before it. */
let generation = 0;

const persist = (key: string, value: string) => {
  AsyncStorage.setItem(key, value).catch(() => {});
};

function parseMilestones(raw: string | null): number[] {
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

let reading: Promise<void> | null = null;

/** Take over what any other runtime recorded. Nothing is announced until it is done. */
export function hydrateCoachProgress(): Promise<void> {
  hydrated = false;
  reading ??= readCoachProgress().finally(() => {
    reading = null;
  });
  return reading;
}

async function readCoachProgress(): Promise<void> {
  const started = generation;
  let stored: string | null = null;
  let milestones: string | null = null;
  try {
    [stored, milestones] = await Promise.all([
      AsyncStorage.getItem(THRESHOLD_KEY),
      AsyncStorage.getItem(MILESTONES_KEY),
    ]);
  } catch {
    // Unreadable storage: carry on with what this runtime knows.
  }
  // An activity started or ended meanwhile: its clean state stands.
  if (started !== generation) {
    hydrated = true;
    return;
  }

  const km = stored == null ? NaN : parseFloat(stored);
  if (Number.isFinite(km)) lastThresholdKm = Math.max(lastThresholdKm ?? 0, km);
  if (milestones != null) milestonesKm = parseMilestones(milestones);
  hydrated = true;
}

/** A new activity: nothing announced yet, no milestones until they are set. */
export async function resetCoachProgress(): Promise<void> {
  generation++;
  lastThresholdKm = 0;
  milestonesKm = [];
  hydrated = true;
  await Promise.all([
    AsyncStorage.setItem(THRESHOLD_KEY, '0'),
    AsyncStorage.removeItem(MILESTONES_KEY),
  ]);
}

/** The activity ended. */
export async function clearCoachProgress(): Promise<void> {
  generation++;
  lastThresholdKm = null;
  milestonesKm = [];
  hydrated = true;
  await Promise.all([
    AsyncStorage.removeItem(THRESHOLD_KEY),
    AsyncStorage.removeItem(MILESTONES_KEY),
  ]);
}

/** Distances (km) the athlete has not reached in any earlier activity. */
export async function setCoachMilestones(thresholdsKm: number[]): Promise<void> {
  milestonesKm = [...thresholdsKm];
  await AsyncStorage.setItem(MILESTONES_KEY, JSON.stringify(milestonesKm));
}

function claimThreshold(km: number): boolean {
  // No threshold on record means the state was lost (reinstall, cleared
  // storage), not that nothing was announced: adopt where the run is rather
  // than re-announcing every kilometre behind us.
  const adopting = lastThresholdKm == null;
  if (!adopting && km <= (lastThresholdKm ?? 0)) return false;
  lastThresholdKm = km;
  persist(THRESHOLD_KEY, String(km));
  return !adopting;
}

/** The furthest milestone just passed; shorter ones behind it are used up silently. */
function claimMilestone(distanceKm: number): number | null {
  const passed = milestonesKm.filter((km) => distanceKm >= km);
  if (passed.length === 0) return null;
  milestonesKm = milestonesKm.filter((km) => distanceKm < km);
  persist(MILESTONES_KEY, JSON.stringify(milestonesKm));
  return Math.max(...passed);
}

export interface CoachProgress {
  settings: AudioCoachSettings;
  tier: 'free' | 'plus' | 'pro';
  /** Whose point log holds the splits; null = the active recording. */
  activityId: number | null;
  distanceKm: number;
  isOnline: boolean;
  /** A workout cue is playing: one sentence, not two — the split is dropped, not delayed. */
  suppressed: boolean;
  /** DEV run simulator only — it has no point log. */
  simulatedPaceMinPerKm?: number;
}

/** Announce whatever became due at this distance. Safe to call on every update. */
export function announceProgress({
  settings,
  tier,
  activityId,
  distanceKm,
  isOnline,
  suppressed,
  simulatedPaceMinPerKm,
}: CoachProgress): void {
  const { intervalKm, language, style } = settings;
  if (!hydrated || !(intervalKm > 0) || !(distanceKm > 0)) return;

  // Rounded: 3 × 0.1 must not become 0.30000000000000004.
  const km = Math.round(Math.floor(distanceKm / intervalKm) * intervalKm * 1000) / 1000;

  if (claimThreshold(km)) {
    if (suppressed) {
      logger.info('audioCoach', 'Split suppressed by workout cue', { km });
    } else {
      // The split just finished, in moving time; without one, the average
      // moving pace so far; without a log, no pace rather than a wrong one.
      const split = simulatedPaceMinPerKm ?? getSplitPaceMinPerKm(activityId, km - intervalKm, km);
      const pace = split ?? getAverageMovingPaceMinPerKm(activityId) ?? undefined;

      let splitDelta: number | undefined;
      if (
        tier === 'pro' &&
        settings.announceSplitDelta &&
        simulatedPaceMinPerKm == null &&
        split != null &&
        km - 2 * intervalKm >= 0
      ) {
        const previous = getSplitPaceMinPerKm(activityId, km - 2 * intervalKm, km - intervalKm);
        // Seconds: positive = slower, negative = faster. From rounded paces, so
        // it agrees with the two paces the athlete actually heard.
        if (previous != null) splitDelta = Math.round(split * 60) - Math.round(previous * 60);
      }

      logger.info('audioCoach', 'Threshold crossed, announcing', {
        km,
        pace,
        source: split != null ? 'split' : pace != null ? 'average' : 'none',
        tier,
      });
      speakText(
        buildAnnouncementText({ language, style, km, pace, splitDelta }),
        settings,
        tier,
        isOnline,
      );
    }
  }

  const milestone = claimMilestone(distanceKm);
  const milestoneText = milestone == null ? null : buildMilestoneAnnouncement(language, milestone);
  // The speech queue plays it after the kilometre. No setTimeout: Android
  // freezes JS timers while the screen is locked.
  if (milestoneText) {
    logger.info('audioCoach', 'Milestone reached', { milestone, distanceKm });
    speakText(milestoneText, settings, tier, isOnline);
  }
}
