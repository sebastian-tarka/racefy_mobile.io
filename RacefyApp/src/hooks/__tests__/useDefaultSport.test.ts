import { act, renderHook } from '@testing-library/react-native';
import { useDefaultSport } from '../useDefaultSport';
import { api } from '../../services/api';

jest.mock('../../services/api', () => ({ api: { getPreferences: jest.fn() } }));
jest.mock('../../services/logger', () => ({ logger: { debug: jest.fn() } }));

const sports = [
  { id: 1, slug: 'running' },
  { id: 2, slug: 'cycling' },
] as any[];

it('does not overwrite a sport chosen while the favourite was still loading', async () => {
  let answer: (value: unknown) => void = () => {};
  (api.getPreferences as jest.Mock).mockReturnValue(new Promise((r) => (answer = r)));
  const { result } = renderHook(() => useDefaultSport(sports, true, false));

  act(() => result.current[1](sports[0]));
  await act(async () => answer({ activity_defaults: { favorite_sport_id: 2 } }));

  expect(result.current[0]?.id).toBe(1);
});
