/**
 * Rest-timer safety net: a local notification for the moment the rest ends,
 * so a locked phone still buzzes. In the background it is the only signal —
 * Android freezes JS timers there. Cancelled whenever the foreground timer
 * finishes first, the athlete skips the rest, or the session ends.
 */

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { logger } from '../logger';

const CHANNEL_ID = 'workout';
/** One rest at a time: scheduling replaces, and a restarted app can still cancel. */
const REST_END_ID = 'strength-rest-end';
const REST_END_TYPE = 'rest_end';

let channelReady = false;
let screenMounted = false;
let queue: Promise<void> = Promise.resolve();

/** One operation at a time, in the order asked: the last request is what stays. */
function enqueue(operation: () => Promise<void>): Promise<void> {
  queue = queue.then(operation).catch((err) => {
    logger.warn('general', 'Rest notification operation failed', { error: err });
  });
  return queue;
}

/** Android 13+ shows the notification permission dialog only once a channel exists. */
export async function ensureRestChannel(): Promise<void> {
  if (Platform.OS !== 'android' || channelReady) return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Workout cues',
      description: 'Rest timer and workout cues',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#10b981',
      sound: 'default',
      enableVibrate: true,
    });
    channelReady = true;
  } catch (err) {
    logger.warn('general', 'Failed to create workout notification channel', { error: err });
  }
}

/** Replace the rest notification with one at `endsAt` (wall clock, ms). */
export function scheduleRestEndNotification(
  endsAt: number,
  content: { title: string; body: string },
): Promise<void> {
  return enqueue(async () => {
    await Notifications.cancelScheduledNotificationAsync(REST_END_ID);
    if (endsAt <= Date.now()) return;
    await ensureRestChannel();
    await Notifications.scheduleNotificationAsync({
      identifier: REST_END_ID,
      content: { ...content, sound: 'default', data: { type: REST_END_TYPE } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: endsAt,
        channelId: CHANNEL_ID,
      },
    });
  });
}

export function cancelRestEndNotification(): Promise<void> {
  return enqueue(() => Notifications.cancelScheduledNotificationAsync(REST_END_ID));
}

/** The session screen gives the cue itself while it is mounted. */
export function setRestScreenMounted(mounted: boolean): void {
  screenMounted = mounted;
}

/**
 * Whether a notification arriving in the foreground would repeat the screen's
 * own cue. The foreground handler asks; in the background nobody does.
 */
export function isSilencedRestEnd(data: Record<string, unknown> | null | undefined): boolean {
  return screenMounted && data?.type === REST_END_TYPE;
}
