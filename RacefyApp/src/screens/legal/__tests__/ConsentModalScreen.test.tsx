import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import { ConsentModalScreen } from '../ConsentModalScreen';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../../../components', () => ({
  ScreenContainer: ({ children }: { children: React.ReactNode }) => children,
  Button: () => null,
}));
jest.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({ setConsentComplete: jest.fn() }),
}));
jest.mock('../../../hooks/useTheme', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('../../../services/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('../../../i18n', () => ({ getCurrentLanguage: () => 'en' }));
jest.mock('../../../services/legal', () => ({
  // The API sends the flag as 0/1, which React would print as text.
  getCurrentDocuments: jest.fn().mockResolvedValue({
    data: [{ version_id: 1, type: 'cookies', version: '1.0', language: 'en', is_required: 0 }],
  }),
  getAvailableLanguages: jest.fn().mockResolvedValue({ supported: ['en'] }),
  submitConsent: jest.fn(),
}));

describe('ConsentModalScreen', () => {
  it('does not print the 0 flag after an optional document title', async () => {
    const screen = render(<ConsentModalScreen />);

    await waitFor(() => screen.getByText('legal.cookies'));
    expect(screen.queryByText(/legal\.cookies0/)).toBeNull();
    expect(screen.queryByText('0')).toBeNull();
  });
});
