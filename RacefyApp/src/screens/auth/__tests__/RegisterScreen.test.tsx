import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { RegisterScreen } from '../RegisterScreen';

const mockRegister = jest.fn();

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-keyboard-controller', () => ({
  KeyboardAvoidingView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../AuthBackButton', () => ({ AuthBackButton: () => null }));
jest.mock('../../../components', () => {
  const { Text: T, TextInput: Field } = jest.requireActual('react-native');
  return {
    ScreenContainer: ({ children }: { children: React.ReactNode }) => children,
    BrandLogo: () => null,
    SocialSignInSection: () => null,
    Button: ({ title, onPress }: { title: string; onPress: () => void }) => (
      <T onPress={onPress}>{`button:${title}`}</T>
    ),
    Input: ({ label, error, ...props }: { label: string; error?: string | string[] }) => (
      <>
        <Field accessibilityLabel={label} {...props} />
        {error ? <T>{Array.isArray(error) ? error[0] : error}</T> : null}
      </>
    ),
  };
});
jest.mock('../../../hooks/useAuth', () => ({ useAuth: () => ({ register: mockRegister }) }));
jest.mock('../../../hooks/useTheme', () => ({ useTheme: () => ({ colors: {} }) }));

const navigation = { navigate: jest.fn(), goBack: jest.fn(), popTo: jest.fn() };
const renderScreen = () => render(<RegisterScreen {...({ navigation, route: {} } as any)} />);

const fill = (screen: ReturnType<typeof renderScreen>) => {
  fireEvent.changeText(screen.getByLabelText('auth.name'), 'Ux Audit');
  fireEvent.changeText(screen.getByLabelText('auth.email'), 'taken@racefy.test');
  fireEvent.changeText(screen.getByLabelText('auth.password'), 'password123');
  fireEvent.changeText(screen.getByLabelText('auth.confirmPassword'), 'password123');
};

describe('RegisterScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('goes to sign in, not back to whatever opened it', () => {
    const screen = renderScreen();

    fireEvent.press(screen.getByText('auth.signIn'));

    expect(navigation.popTo).toHaveBeenCalledWith('Login');
    expect(navigation.goBack).not.toHaveBeenCalled();
  });

  it('drops a field error as soon as that field is edited', () => {
    const screen = renderScreen();
    fireEvent.press(screen.getByText('button:auth.createAccount'));

    fireEvent.changeText(screen.getByLabelText('auth.name'), 'U');

    expect(screen.queryByText('auth.validation.nameRequired')).toBeNull();
    expect(screen.getByText('auth.validation.emailRequired')).toBeTruthy();
  });

  it('shows a taken email under the field instead of in a dialog', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockRegister.mockRejectedValue({
      status: 422,
      message: 'The email has already been taken.',
      errors: { email: ['The email has already been taken.'] },
    });
    const screen = renderScreen();
    fill(screen);

    fireEvent.press(screen.getByText('button:auth.createAccount'));

    await waitFor(() => screen.getByText('The email has already been taken.'));
    expect(alert).not.toHaveBeenCalled();
  });
});
