import { act, renderHook } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { announceProgress, resetCoachProgress } from '../../services/audioCoach/announcer';
import { speakText } from '../../services/audioCoach/tts';
import { DEFAULT_AUDIO_COACH_SETTINGS } from '../../types/audioCoach';
import { useAudioCoach } from '../useAudioCoach';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => ({ addEventListener: () => () => {} }));
jest.mock('../../services/logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock('../../services/audioCoach/tts', () => ({
  speakText: jest.fn(),
  stopSpeaking: jest.fn(),
}));
jest.mock('../../services/audioCoach/splitPace', () => ({
  getSplitPaceMinPerKm: () => 5.5,
  getAverageMovingPaceMinPerKm: () => null,
}));

const THRESHOLD_KEY = '@racefy:audioCoach:bgLastThreshold';
const settings = {
  ...DEFAULT_AUDIO_COACH_SETTINGS,
  enabled: true,
  language: 'pl' as const,
  style: 'neutral' as const,
};
const flush = () => act(async () => void (await new Promise((r) => setImmediate(r))));

let onAppState: (state: string) => void;
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  await resetCoachProgress();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_e, cb: any) => {
    onAppState = cb;
    return { remove: jest.fn() } as any;
  });
});

const mount = (km: number) =>
  renderHook(
    ({ d }: { d: number }) => useAudioCoach({ settings, totalDistanceKm: d, activityId: 7 }),
    { initialProps: { d: km } },
  );

it('announces a kilometre once', async () => {
  const h = mount(0.9);
  await flush();
  h.rerender({ d: 1.01 });
  h.rerender({ d: 1.02 });
  expect(speakText).toHaveBeenCalledTimes(1);
});

it('is silent about a kilometre the background task took in the same runtime', async () => {
  const h = mount(0.9);
  await flush();
  announceProgress({
    settings,
    tier: 'free',
    activityId: 7,
    distanceKm: 1,
    isOnline: true,
    suppressed: false,
  });
  h.rerender({ d: 1.01 });
  await flush();
  expect(speakText).toHaveBeenCalledTimes(1);
});

it('reads storage before judging the distance after coming back', async () => {
  const h = mount(0.9);
  await flush();
  await AsyncStorage.setItem(THRESHOLD_KEY, '4');
  act(() => onAppState('active'));
  h.rerender({ d: 4.3 }); // the merged background distance
  await flush();
  expect(speakText).not.toHaveBeenCalled();
  h.rerender({ d: 5 });
  expect(speakText).toHaveBeenCalledTimes(1);
});

it('announces a kilometre finished while storage was still being read', async () => {
  const h = mount(0.9);
  h.rerender({ d: 1.0 });
  await flush();
  expect(speakText).toHaveBeenCalledTimes(1);
});
