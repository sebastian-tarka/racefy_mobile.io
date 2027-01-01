/**
 * What the end-of-rest signal needs from the system while the app is hidden:
 * permission to notify, and — on Android — an exact alarm. Android 14+ leaves
 * SCHEDULE_EXACT_ALARM off on new installs, and an approximate alarm may come
 * many minutes late; exemption from battery optimization grants exact ones too.
 */

import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { isBatteryOptimized, requestIgnoreBatteryOptimizations } from '../batteryOptimization';
import { logger } from '../logger';
import { ensureRestChannel } from './restTimerNotification';

const NOTIFICATION_PROMPT_KEY = '@racefy_rest_notification_prompt_shown';
const BATTERY_PROMPT_KEY = '@racefy_rest_battery_prompt_shown';

let prompting = false;

/**
 * Ask for what is missing, each thing once ever. Resolves to true when
 * something was changed, so the running rest has to be scheduled again — an
 * alarm set before the exemption stays approximate.
 */
export async function maybePromptRestSignal(t: (key: string) => string): Promise<boolean> {
  if (prompting) return false;
  prompting = true;
  try {
    const notifications = await ensureNotifications();
    if (notifications === 'denied') return false; // an exact alarm would have nothing to show
    return (await promptBattery(t)) || notifications === 'just-granted';
  } catch (err) {
    logger.warn('general', 'Rest signal prompt failed', { error: err });
    return false;
  } finally {
    prompting = false;
  }
}

async function ensureNotifications(): Promise<'granted' | 'just-granted' | 'denied'> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return 'granted';
  if (!current.canAskAgain || (await AsyncStorage.getItem(NOTIFICATION_PROMPT_KEY))) {
    return 'denied';
  }
  await AsyncStorage.setItem(NOTIFICATION_PROMPT_KEY, '1');
  await ensureRestChannel();
  return (await Notifications.requestPermissionsAsync()).granted ? 'just-granted' : 'denied';
}

async function promptBattery(t: (key: string) => string): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if (await AsyncStorage.getItem(BATTERY_PROMPT_KEY)) return false;
  if (!(await isBatteryOptimized())) return false;
  await AsyncStorage.setItem(BATTERY_PROMPT_KEY, '1');

  return new Promise<boolean>((resolve) => {
    Alert.alert(
      t('strengthPlans.session.batteryPrompt.title'),
      t('strengthPlans.session.batteryPrompt.message'),
      [
        {
          text: t('strengthPlans.session.batteryPrompt.later'),
          style: 'cancel',
          onPress: () => resolve(false),
        },
        {
          text: t('strengthPlans.session.batteryPrompt.allow'),
          onPress: () => void requestIgnoreBatteryOptimizations().then(() => resolve(true)),
        },
      ],
      // Dismissing it any other way would leave the promise, and the guard, hanging.
      { cancelable: false },
    );
  });
}
