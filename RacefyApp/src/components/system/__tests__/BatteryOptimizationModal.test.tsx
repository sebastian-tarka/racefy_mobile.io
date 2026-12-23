import React from 'react';
import { Platform } from 'react-native';
import { render, waitFor } from '@testing-library/react-native';
import { BatteryOptimizationModal } from '../BatteryOptimizationModal';

let mockAuth = { isAuthenticated: true, requiresConsent: false };

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0 }),
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn(),
}));
jest.mock('../../../hooks/useAuth', () => ({ useAuth: () => mockAuth }));
jest.mock('../../../hooks/useTheme', () => ({ useTheme: () => ({ colors: {} }) }));

describe('BatteryOptimizationModal', () => {
  beforeAll(() => {
    Platform.OS = 'android';
  });

  it('waits until the consents are accepted', async () => {
    mockAuth = { isAuthenticated: true, requiresConsent: true };
    const screen = render(<BatteryOptimizationModal />);

    expect(screen.queryByText('batteryOptimization.title')).toBeNull();

    mockAuth = { isAuthenticated: true, requiresConsent: false };
    screen.rerender(<BatteryOptimizationModal />);

    // First render of Modal is slow on a loaded machine.
    await waitFor(() => screen.getByText('batteryOptimization.title'), { timeout: 5000 });
  });
});
