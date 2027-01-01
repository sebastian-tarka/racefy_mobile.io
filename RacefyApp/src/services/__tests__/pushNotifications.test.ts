import * as Notifications from 'expo-notifications';
import { api } from '../api';
import { pushNotificationService } from '../pushNotifications';
import { setRestScreenMounted } from '../strength/restTimerNotification';

jest.mock('expo-notifications', () => ({ setNotificationHandler: jest.fn() }));
jest.mock('expo-device', () => ({ isDevice: true }));
jest.mock('expo-constants', () => ({ expoConfig: {} }));
jest.mock('../api', () => ({
  api: { registerDevice: jest.fn(), unregisterDevice: jest.fn() },
}));
jest.mock('../logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

describe('pushNotificationService', () => {
  it('unregisters only this phone, by sending its token', async () => {
    (api.registerDevice as jest.Mock).mockResolvedValue({});
    (api.unregisterDevice as jest.Mock).mockResolvedValue({});
    // The token normally comes from the OS during initialize().
    Object.assign(pushNotificationService, { pushToken: 'ExponentPushToken[this-phone]' });

    await pushNotificationService.registerWithBackend();
    await pushNotificationService.unregisterFromBackend();

    expect(api.unregisterDevice).toHaveBeenCalledWith('ExponentPushToken[this-phone]');
  });
});

describe('foreground notifications', () => {
  // Registered when the module loads, before any test clears the mock.
  const { handleNotification } = (Notifications.setNotificationHandler as jest.Mock).mock
    .calls[0][0];
  const show = async (data: unknown) =>
    (await handleNotification({ request: { content: { data } } })) as Record<string, boolean>;

  it('keeps the rest-end notification quiet while the session screen gives the cue', async () => {
    setRestScreenMounted(true);
    expect(Object.values(await show({ type: 'rest_end' }))).not.toContain(true);
    expect((await show({ type: 'comment' })).shouldPlaySound).toBe(true);
    expect((await show(null)).shouldShowBanner).toBe(true);
    setRestScreenMounted(false);
    expect((await show({ type: 'rest_end' })).shouldPlaySound).toBe(true);
  });
});
