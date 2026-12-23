import React from 'react';
import { act, render } from '@testing-library/react-native';
import { NetworkStatusBar } from '../NetworkStatusBar';

let mockListener: (state: { isConnected: boolean }) => void;

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: (listener: typeof mockListener) => {
    mockListener = listener;
    return () => {};
  },
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0 }) }));
jest.mock('../../../hooks/useTheme', () => ({ useTheme: () => ({ colors: {} }) }));

describe('NetworkStatusBar', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('stops covering the header while still offline, then reports the return', () => {
    const screen = render(<NetworkStatusBar />);

    act(() => mockListener({ isConnected: false }));
    expect(screen.getByText('network.offline')).toBeTruthy();

    act(() => jest.advanceTimersByTime(5000));
    expect(screen.queryByText('network.offline')).toBeNull();

    act(() => mockListener({ isConnected: true }));
    expect(screen.getByText('network.backOnline')).toBeTruthy();
  });
});
