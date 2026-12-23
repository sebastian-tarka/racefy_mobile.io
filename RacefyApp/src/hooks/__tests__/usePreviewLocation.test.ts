import { AppState } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { usePreviewLocation } from '../usePreviewLocation';

const mockRequest = jest.fn();

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn().mockResolvedValue({ coords: { latitude: 51, longitude: 22 } }),
}));
jest.mock('../usePermissions', () => {
  const requestActivityTrackingPermissions = () => mockRequest();
  return { usePermissions: () => ({ requestActivityTrackingPermissions }) };
});
jest.mock('../../services/logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const flush = () => act(async () => {});

describe('usePreviewLocation', () => {
  let onAppState: (state: string) => void;

  beforeEach(() => {
    mockRequest.mockReset();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      onAppState = listener as typeof onAppState;
      return { remove: jest.fn() } as any;
    });
  });

  it('asks once, a refusal does not bring the prompt straight back', async () => {
    // Denies the first few times only, so that a regression fails instead of hanging.
    let calls = 0;
    mockRequest.mockImplementation(async () => ++calls > 5);

    renderHook(() => usePreviewLocation(true, false, false, null));
    for (let i = 0; i < 6; i++) await flush();

    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  it('picks the position up after permission is granted in system settings', async () => {
    mockRequest.mockResolvedValueOnce(false).mockResolvedValue(true);
    const { result } = renderHook(() => usePreviewLocation(true, false, false, null));
    await flush();

    (Location.getForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
    await act(async () => onAppState('active'));
    await flush();

    expect(result.current.previewLocation).toEqual({ lat: 51, lng: 22 });
  });
});
