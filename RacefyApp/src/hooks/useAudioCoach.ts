import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { announceProgress, hydrateCoachProgress } from '../services/audioCoach/announcer';
import { buildEndAnnouncement, buildStartAnnouncement } from '../services/audioCoach/templates';
import { speakText, stopSpeaking } from '../services/audioCoach/tts';
import { isSplitSuppressed } from '../services/workout/audioArbiter';
import type { AudioCoachSettings } from '../types/audioCoach';

/** Same key as in backgroundLocation.ts */
const BG_AUDIO_TIER_KEY = '@racefy:audioCoach:tier';

interface UseAudioCoachParams {
  settings: AudioCoachSettings;
  totalDistanceKm: number;
  userTier?: 'free' | 'plus' | 'pro';
  /**
   * The recording whose point log holds the splits (server id, or the
   * provisional id of an offline start).
   */
  activityId?: number | null;
  /** DEV run simulator only: it has no point log to read a pace from. */
  simulatedPaceMinPerKm?: number;
}

/**
 * Foreground half of the audio coach: feeds every distance update to the
 * announcer it shares with the background task, which decides what is due.
 * Idempotent — safe to call every render.
 */
export function useAudioCoach({
  settings,
  totalDistanceKm,
  userTier = 'free',
  activityId = null,
  simulatedPaceMinPerKm,
}: UseAudioCoachParams): void {
  const isOnlineRef = useRef(true);
  /** Bumped when storage has been read, to judge a distance that came meanwhile. */
  const [hydrations, setHydrations] = useState(0);

  // Track network state
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      isOnlineRef.current = state.isConnected ?? true;
    });
    return () => unsubscribe();
  }, []);

  // Mirror the subscription tier for the background task — it has no auth
  // context, and without the tier it would always announce with the offline
  // system voice even when the user configured an AI voice.
  useEffect(() => {
    AsyncStorage.setItem(BG_AUDIO_TIER_KEY, userTier).catch(() => {});
  }, [userTier]);

  // On mount and on every return to the app: learn what was announced without
  // us before looking at the distance.
  useEffect(() => {
    let mounted = true;
    const hydrate = () =>
      void hydrateCoachProgress().then(() => {
        if (mounted) setHydrations((n) => n + 1);
      });
    hydrate();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') hydrate();
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  // Stop speech only on unmount (not when disabled — preview may be playing from Settings)
  const prevEnabledRef = useRef(settings.enabled);
  useEffect(() => {
    // Only stop if transitioning from enabled → disabled (user toggled off mid-session)
    if (prevEnabledRef.current && !settings.enabled) {
      stopSpeaking();
    }
    prevEnabledRef.current = settings.enabled;
  }, [settings.enabled]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (!settings.enabled) return;
    announceProgress({
      settings,
      tier: userTier,
      activityId,
      distanceKm: totalDistanceKm,
      isOnline: isOnlineRef.current,
      suppressed: isSplitSuppressed(),
      simulatedPaceMinPerKm,
    });
  }, [settings, totalDistanceKm, userTier, activityId, simulatedPaceMinPerKm, hydrations]);
}

/**
 * Speak start/end announcements. Call directly from event handlers.
 */
export function announceStart(
  settings: AudioCoachSettings,
  userTier: 'free' | 'plus' | 'pro' = 'free',
  isOnline = true,
): void {
  if (!settings.enabled) return;
  const text = buildStartAnnouncement(settings.language);
  speakText(text, settings, userTier, isOnline);
}

export function announceEnd(
  settings: AudioCoachSettings,
  totalKm: number,
  avgPaceMinPerKm: number,
  userTier: 'free' | 'plus' | 'pro' = 'free',
  isOnline = true,
): void {
  if (!settings.enabled) return;
  const text = buildEndAnnouncement(settings.language, totalKm, avgPaceMinPerKm);
  speakText(text, settings, userTier, isOnline);
}
