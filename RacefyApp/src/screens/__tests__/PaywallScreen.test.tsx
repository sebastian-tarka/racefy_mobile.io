import React from 'react';
import { Linking, Platform } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { PaywallScreen } from '../PaywallScreen';

const mockNavigate = jest.fn();

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
  useRoute: () => ({ params: {} }),
}));
jest.mock('../../components', () => ({
  ScreenContainer: ({ children }: { children: React.ReactNode }) => children,
  ScreenHeader: () => null,
}));
jest.mock('../../hooks/useSubscription', () => ({
  useSubscription: () => ({ tier: 'free', isTrial: false, remainingDays: 0 }),
}));
jest.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ refreshUser: jest.fn(), user: { id: 1 }, isImpersonating: false }),
}));
jest.mock('../../hooks/useTheme', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('../../services/revenuecat', () => ({
  ensureRevenueCatIdentity: jest.fn(),
  getOfferings: jest.fn().mockResolvedValue(null),
  purchasePackage: jest.fn(),
  restorePurchases: jest.fn(),
}));
jest.mock('../../services/api', () => ({
  api: {
    getSubscriptionPlans: jest.fn().mockResolvedValue({ plans: [] }),
    getSubscriptionFeatures: jest.fn().mockResolvedValue({ features: {} }),
  },
}));
jest.mock('../../services/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('../../utils/formatters', () => ({ formatPrice: () => '' }));

describe('PaywallScreen', () => {
  it.each([
    ['legal.terms', 'terms'],
    ['legal.privacy', 'privacy'],
  ])('opens the legal document from %s', async (label, documentType) => {
    const screen = render(<PaywallScreen />);

    await waitFor(() => screen.getByText(label));
    fireEvent.press(screen.getByText(label));

    expect(mockNavigate).toHaveBeenCalledWith('LegalDocuments', { documentType });
  });

  it.each([
    ['ios', 'subscription.autoRenewIos'],
    ['android', 'subscription.autoRenewAndroid'],
  ])('states the auto-renewal terms of the %s store', async (os, key) => {
    Platform.OS = os as typeof Platform.OS;
    const screen = render(<PaywallScreen />);

    await waitFor(() => screen.getByText(key));
  });

  it.each([
    ['ios', 'https://apps.apple.com/account/subscriptions'],
    ['android', 'https://play.google.com/store/account/subscriptions'],
  ])('opens subscription management of the %s store', async (os, url) => {
    Platform.OS = os as typeof Platform.OS;
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const screen = render(<PaywallScreen />);

    await waitFor(() => screen.getByText('subscription.manageSub'));
    fireEvent.press(screen.getByText('subscription.manageSub'));

    expect(openURL).toHaveBeenCalledWith(url);
  });
});
