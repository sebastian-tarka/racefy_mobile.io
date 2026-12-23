import { renderHook, waitFor } from '@testing-library/react-native';
import { useHomeConfig } from '../useHomeConfig';
import { api } from '../../services/api';

const mockI18n = { language: 'en' };
jest.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: mockI18n }) }));
jest.mock('../../services/api', () => ({ api: { getHomeConfig: jest.fn() } }));
jest.mock('../../services/logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('../useForegroundInterval', () => ({ useForegroundInterval: jest.fn() }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(),
}));

it('asks for the cards again when the language changes', async () => {
  (api.getHomeConfig as jest.Mock).mockResolvedValue({ data: { sections: [] }, meta: {} });
  const { rerender } = renderHook(() => useHomeConfig());
  await waitFor(() => expect(api.getHomeConfig).toHaveBeenCalledTimes(1));

  mockI18n.language = 'pl';
  rerender({});

  await waitFor(() => expect(api.getHomeConfig).toHaveBeenCalledTimes(2));
});
