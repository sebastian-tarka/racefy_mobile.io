import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { isBatteryOptimized, requestIgnoreBatteryOptimizations } from '../../batteryOptimization';
import { maybePromptRestSignal } from '../restSignalPrompt';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../logger', () => ({ logger: { warn: jest.fn() } }));
jest.mock('../restTimerNotification', () => ({ ensureRestChannel: jest.fn(async () => {}) }));
jest.mock('../../batteryOptimization', () => ({
  isBatteryOptimized: jest.fn(),
  requestIgnoreBatteryOptimizations: jest.fn(async () => {}),
}));
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
}));

const t = (key: string) => key;
const realOS = Platform.OS;
let choose: 'allow' | 'later';
let alert: jest.SpyInstance;

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  Platform.OS = 'android';
  choose = 'allow';
  alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
    buttons?.[choose === 'allow' ? 1 : 0].onPress?.();
  });
  (isBatteryOptimized as jest.Mock).mockResolvedValue(true);
  (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
});
afterAll(() => {
  Platform.OS = realOS;
});

it('asks about the battery once, and says the rest should be scheduled again', async () => {
  expect(await maybePromptRestSignal(t)).toBe(true);
  expect(requestIgnoreBatteryOptimizations).toHaveBeenCalledTimes(1);
  expect(await maybePromptRestSignal(t)).toBe(false);
  expect(alert).toHaveBeenCalledTimes(1);
});

it('does not come back after a refusal', async () => {
  choose = 'later';
  expect(await maybePromptRestSignal(t)).toBe(false);
  await maybePromptRestSignal(t);
  expect(alert).toHaveBeenCalledTimes(1);
  expect(requestIgnoreBatteryOptimizations).not.toHaveBeenCalled();
});

it('shows one dialog when two rests start while it is open', async () => {
  await Promise.all([maybePromptRestSignal(t), maybePromptRestSignal(t)]);
  expect(alert).toHaveBeenCalledTimes(1);
});

it('leaves an already exempt phone and iOS alone', async () => {
  (isBatteryOptimized as jest.Mock).mockResolvedValue(false);
  await maybePromptRestSignal(t);
  Platform.OS = 'ios';
  (isBatteryOptimized as jest.Mock).mockResolvedValue(true);
  await maybePromptRestSignal(t);
  expect(alert).not.toHaveBeenCalled();
});

it('asks for notifications first, once, and skips the battery when refused', async () => {
  (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({
    granted: false,
    canAskAgain: true,
  });
  (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
  await maybePromptRestSignal(t);
  await maybePromptRestSignal(t);
  expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(alert).not.toHaveBeenCalled();
});

it('goes on to the battery once notifications are allowed', async () => {
  (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({
    granted: false,
    canAskAgain: true,
  });
  (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
  expect(await maybePromptRestSignal(t)).toBe(true);
  expect(alert).toHaveBeenCalledTimes(1);
});
