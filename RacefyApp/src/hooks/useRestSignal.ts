import { useEffect, useRef } from 'react';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { maybePromptRestSignal } from '../services/strength/restSignalPrompt';
import {
  cancelRestEndNotification,
  scheduleRestEndNotification,
  setRestScreenMounted,
} from '../services/strength/restTimerNotification';
import { playCue } from '../services/workout/cues';
import type { RestState } from './useWorkoutSession';

/** Later than this the rest ended in the background, and the notification said so. */
const LATE_CUE_MS = 3000;

interface UseRestSignalParams {
  rest: RestState | null;
  restRemaining: number | null;
  nextExerciseName: string;
  finishRest: (actualSeconds: number) => void;
}

/**
 * Tells the athlete the rest is over: a sound and a vibration on the session
 * screen, a notification everywhere else. Leaving the screen does not end the
 * rest, so the notification outlives it; whatever ends the session cancels it.
 */
export function useRestSignal({
  rest,
  restRemaining,
  nextExerciseName,
  finishRest,
}: UseRestSignalParams): void {
  const { t } = useTranslation();
  const scheduledEndRef = useRef<number | null>(null);

  useEffect(() => {
    setRestScreenMounted(true);
    return () => setRestScreenMounted(false);
  }, []);

  useEffect(() => {
    const previousEnd = scheduledEndRef.current;
    if (!rest) {
      // No rest yet on mount only means the session is still loading.
      if (previousEnd != null) void cancelRestEndNotification();
      scheduledEndRef.current = null;
      return;
    }
    if (previousEnd === rest.endsAt) return;
    scheduledEndRef.current = rest.endsAt;

    const schedule = () => {
      if (scheduledEndRef.current == null) return;
      void scheduleRestEndNotification(scheduledEndRef.current, {
        title: t('strengthPlans.session.notification.title'),
        body: t('strengthPlans.session.notification.body', { exercise: nextExerciseName }),
      });
    };
    schedule();
    // The countdown runs on behind the dialog; the rest may be over by the answer.
    if (previousEnd == null) {
      void maybePromptRestSignal(t).then((changed) => {
        if (changed) schedule();
      });
    }
  }, [rest, nextExerciseName, t]);

  useEffect(() => {
    if (rest && restRemaining === 0) {
      if (Date.now() - rest.endsAt <= LATE_CUE_MS) {
        void playCue('go');
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      finishRest(rest.seconds);
    }
    // finishRest is stable per rest; restRemaining ticks once per second.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restRemaining]);
}
