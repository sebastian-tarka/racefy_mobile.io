import { api } from '../api';
import { pushNotificationService } from '../pushNotifications';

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
