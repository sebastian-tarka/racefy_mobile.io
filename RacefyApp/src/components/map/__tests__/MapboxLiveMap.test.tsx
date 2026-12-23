import React from 'react';
import { Linking } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { MapboxLiveMap } from '../MapboxLiveMap';

jest.mock('@rnmapbox/maps', () => ({ default: { setAccessToken: jest.fn() } }), {
  virtual: true,
});
jest.mock('../../../services/logger', () => ({ logger: { debug: jest.fn(), warn: jest.fn() } }));
jest.mock('../../../config/api', () => ({ MAPBOX_ACCESS_TOKEN: 'pk.test' }));
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(() => new Promise(() => {})),
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../../../hooks/useTheme', () => ({
  useTheme: () => ({ colors: {}, isDark: true }),
}));

const permission = Location.getForegroundPermissionsAsync as jest.Mock;
const map = <MapboxLiveMap livePoints={[]} currentPosition={null} gpsSignalQuality="disabled" />;

describe('MapboxLiveMap without a position', () => {
  it('keeps waiting while the permission is not refused', async () => {
    permission.mockResolvedValue({ status: 'granted' });
    const view = render(map);
    await waitFor(() => expect(permission).toHaveBeenCalled());
    expect(view.getByText('recording.fetchingLocation')).toBeTruthy();
  });

  it('explains a refusal and leads to system settings', async () => {
    permission.mockResolvedValue({ status: 'denied' });
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const view = render(map);

    fireEvent.press(await view.findByText('permissions.settings.open'));

    expect(view.queryByText('recording.fetchingLocation')).toBeNull();
    expect(openSettings).toHaveBeenCalled();
  });
});
