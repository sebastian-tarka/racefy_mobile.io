import * as Speech from 'expo-speech';
import { logger } from '../logger';
import { synthesize } from './api';
import { ensureAudioMode, speakDucked, withAudioFocus } from './audioSession';
import { playBase64Mp3 } from '../audio/playBase64Mp3';
import type { AudioCoachSettings } from '../../types/audioCoach';
import { getErrorMessage, getErrorStatus } from '../../utils/errors';

const SYNTH_TIMEOUT_MS = 8000;

/**
 * A task running longer than this is stuck. The players' own safety timeouts are
 * JS timers, which Android freezes behind a locked screen, so the queue has to
 * notice by the clock — otherwise one lost callback silences the whole workout.
 * Longer than any clip (see MP3_SAFETY_TIMEOUT_MS).
 */
const STUCK_TASK_MS = 90_000;

/** "Kilometre 3" is wrong information by the time it has waited this long. */
const STALE_ANNOUNCEMENT_MS = 60_000;

/** Simple queue to prevent overlapping announcements */
let isSpeaking = false;
let taskStartedAt = 0;
/** Bumped per task, so that an abandoned one ending late does not release the queue. */
let taskId = 0;
const queue: (() => Promise<void>)[] = [];

async function processQueue() {
  if (isSpeaking || queue.length === 0) return;
  isSpeaking = true;
  taskStartedAt = Date.now();
  const id = ++taskId;
  logger.debug('audioCoach', 'processQueue: starting task', { queueLength: queue.length });

  const task = queue.shift()!;
  try {
    await task();
  } catch (err) {
    logger.error('audioCoach', 'Queue task failed', { error: err });
  } finally {
    if (id === taskId) {
      isSpeaking = false;
      logger.debug('audioCoach', 'processQueue: task done');
      processQueue();
    }
  }
}

function enqueue(task: () => Promise<void>) {
  queue.push(task);
  logger.debug('audioCoach', 'enqueue: added task', { queueLength: queue.length, isSpeaking });
  if (isSpeaking && Date.now() - taskStartedAt > STUCK_TASK_MS) {
    logger.warn('audioCoach', 'Audio task stuck, moving on', { queueLength: queue.length });
    isSpeaking = false;
  }
  processQueue();
}

/**
 * Run an arbitrary audio task (an earcon, a pre-recorded clip) through the
 * same serial queue as speech, so it never overlaps an announcement and plays
 * in the order it was requested — a workout tone followed by its sentence.
 */
export function enqueueAudioTask(task: () => Promise<void>): void {
  enqueue(task);
}

/**
 * Language code mapping for expo-speech
 */
const SPEECH_LANG_MAP: Record<string, string> = {
  en: 'en-US',
  pl: 'pl-PL',
  de: 'de-DE',
  fr: 'fr-FR',
  es: 'es-ES',
  it: 'it-IT',
  pt: 'pt-PT',
};

/**
 * Speak text using offline expo-speech as fallback
 */
async function speakOffline(text: string, settings: AudioCoachSettings): Promise<void> {
  logger.debug('audioCoach', 'speakOffline: starting', {
    text: text.substring(0, 80),
    language: settings.language,
  });
  // speakDucked holds audio focus for the utterance (platform TTS does not
  // request it on Android) and never rejects, so the queue keeps draining.
  await speakDucked(text, {
    language: SPEECH_LANG_MAP[settings.language] || 'en-US',
    rate: settings.speechRate,
    pitch: settings.speechPitch,
  });
  logger.debug('audioCoach', 'speakOffline: done');
}

/**
 * Attempt AI TTS via backend, with timeout
 */
async function speakAi(text: string, settings: AudioCoachSettings): Promise<boolean> {
  try {
    await ensureAudioMode();
    const result = await synthesize(
      text,
      settings.aiVoice,
      settings.language,
      settings.speechRate,
      SYNTH_TIMEOUT_MS,
    );

    if (!result.audio_base64) {
      logger.warn('audioCoach', 'Empty audio response from AI TTS');
      return false;
    }

    // Focus is held only around playback, not the synth network call — the
    // music must not dip while we wait for the backend.
    await withAudioFocus(() => playBase64Mp3(result.audio_base64, `audiocoach_${Date.now()}`));

    return true;
  } catch (error) {
    const status = getErrorStatus(error);
    if (status === 403 || status === 402 || status === 429 || status === 502) {
      logger.warn('audioCoach', `AI TTS returned ${status}, falling back to offline`, {
        status,
        error: getErrorMessage(error) || String(error),
      });
    } else {
      logger.warn('audioCoach', 'AI TTS failed, falling back to offline', {
        error: getErrorMessage(error) || String(error),
      });
    }
    return false;
  }
}

/**
 * Main entry point: speak announcement text.
 * Uses AI TTS if enabled and online, falls back to expo-speech.
 */
export function speakText(
  text: string,
  settings: AudioCoachSettings,
  userTier: 'free' | 'plus' | 'pro',
  isOnline: boolean,
): void {
  const requestedAt = Date.now();
  enqueue(async () => {
    if (Date.now() - requestedAt > STALE_ANNOUNCEMENT_MS) {
      logger.warn('audioCoach', 'Announcement waited too long, skipping');
      return;
    }

    logger.info('audioCoach', 'Speaking announcement', {
      textLength: text.length,
      useAi: settings.useAiVoice,
      tier: userTier,
      isOnline,
    });

    // Only use AI voice for Plus/Pro tiers, when enabled and online
    const shouldUseAi = settings.useAiVoice && userTier !== 'free' && isOnline;

    if (shouldUseAi) {
      const success = await speakAi(text, settings);
      if (success) return;
      // Fall through to offline on failure
    }

    // Fallback: offline TTS
    try {
      await speakOffline(text, settings);
    } catch {
      logger.error('audioCoach', 'Both AI and offline TTS failed');
    }
  });
}

/**
 * Stop any current speech and clear the queue
 */
export function stopSpeaking(): void {
  queue.length = 0;
  Speech.stop();
}
