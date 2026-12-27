import React from 'react';
import { Alert, Linking } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { DeleteAccountForm } from '../DeleteAccountForm';

let mockUser: { has_password?: boolean } = {};

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('expo-haptics', () => ({ ImpactFeedbackStyle: {}, NotificationFeedbackType: {} }));
jest.mock('../../../../components', () => {
  const { Text, TextInput } = require('react-native');
  return {
    Button: ({ title, onPress }: { title: string; onPress: () => void }) => (
      <Text onPress={onPress}>{title}</Text>
    ),
    Input: ({ label }: { label: string }) => <TextInput accessibilityLabel={label} />,
  };
});
jest.mock('../../../../hooks/useAuth', () => ({
  useAuth: () => ({ logout: jest.fn(), user: mockUser }),
}));
jest.mock('../../../../hooks/useHaptics', () => ({ triggerHaptic: jest.fn() }));
jest.mock('../../../../hooks/useTheme', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('../../../../services/api', () => ({ api: { deleteAccount: jest.fn() } }));
jest.mock('../../../../services/logger', () => ({ logger: { error: jest.fn() } }));

describe('DeleteAccountForm', () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

  beforeEach(() => alert.mockClear());

  it('asks an account without a password only for confirmation', () => {
    mockUser = { has_password: false };
    const screen = render(<DeleteAccountForm />);

    expect(screen.queryByLabelText('settings.confirmPassword')).toBeNull();
    fireEvent.press(screen.getByText('settings.deleteAccountButton'));

    expect(alert.mock.calls[0][1]).toBe('settings.deleteAccountConfirm');
  });

  it('still requires the password of an account that has one', () => {
    mockUser = { has_password: true };
    const screen = render(<DeleteAccountForm />);

    fireEvent.press(screen.getByText('settings.deleteAccountButton'));

    expect(alert.mock.calls[0][1]).toBe('settings.passwordRequiredForDelete');
  });

  it('warns that store billing continues and links to the subscriptions', () => {
    mockUser = {};
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const screen = render(<DeleteAccountForm />);

    screen.getByText('settings.deleteAccountSubscriptionNote');
    fireEvent.press(screen.getByText('subscription.manageSub'));

    expect(openURL).toHaveBeenCalledWith(expect.stringContaining('subscriptions'));
  });
});
