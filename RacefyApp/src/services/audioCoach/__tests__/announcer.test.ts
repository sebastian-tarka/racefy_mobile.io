import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_AUDIO_COACH_SETTINGS } from '../../../types/audioCoach';
import * as announcer from '../announcer';
import { getAverageMovingPaceMinPerKm, getSplitPaceMinPerKm } from '../splitPace';
import { speakText } from '../tts';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock('../tts', () => ({ speakText: jest.fn() }));
jest.mock('../splitPace', () => ({
  getSplitPaceMinPerKm: jest.fn(),
  getAverageMovingPaceMinPerKm: jest.fn(),
}));

const THRESHOLD_KEY = '@racefy:audioCoach:bgLastThreshold';
const spoken = () => (speakText as jest.Mock).mock.calls.map((c) => c[0] as string);

const progress = (distanceKm: number, over: Partial<announcer.CoachProgress> = {}) =>
  announcer.announceProgress({
    settings: {
      ...DEFAULT_AUDIO_COACH_SETTINGS,
      enabled: true,
      language: 'pl',
      style: 'neutral',
      intervalKm: 1,
    },
    tier: 'free',
    activityId: 7,
    distanceKm,
    isOnline: true,
    suppressed: false,
    ...over,
  });

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  (getSplitPaceMinPerKm as jest.Mock).mockReturnValue(5.5);
  (getAverageMovingPaceMinPerKm as jest.Mock).mockReturnValue(null);
  await announcer.resetCoachProgress();
});

it('announces each threshold once, whoever asks', () => {
  progress(1.01);
  progress(1.02);
  progress(1.9);
  progress(2.0);
  expect(spoken()).toEqual([
    '1 kilometr. Tempo 5 minut 30 sekund na kilometr.',
    '2 kilometry. Tempo 5 minut 30 sekund na kilometr.',
  ]);
});

it('stays quiet about a kilometre another context announced while we were away', async () => {
  await AsyncStorage.setItem(THRESHOLD_KEY, '3');
  const reading = announcer.hydrateCoachProgress();
  progress(3.05); // the distance arrives before the storage answer does
  expect(spoken()).toEqual([]);
  await reading;
  progress(3.05);
  expect(spoken()).toEqual([]);
  progress(4);
  expect(spoken()).toHaveLength(1);
});

it('a read that started before a new activity does not overwrite its clean state', async () => {
  await AsyncStorage.setItem(THRESHOLD_KEY, '9');
  const stale = announcer.hydrateCoachProgress();
  const reset = announcer.resetCoachProgress();
  await Promise.all([stale, reset]);
  progress(1);
  expect(spoken()).toHaveLength(1);
});

it('adopts the current kilometre when the state was lost', async () => {
  await announcer.clearCoachProgress();
  progress(6.2);
  expect(spoken()).toEqual([]);
  progress(7);
  expect(spoken()).toHaveLength(1);
});

it('uses up a suppressed threshold without speaking', () => {
  progress(1, { suppressed: true });
  progress(1.1);
  expect(spoken()).toEqual([]);
});

it('falls back to the average moving pace, then to no pace at all', () => {
  (getSplitPaceMinPerKm as jest.Mock).mockReturnValue(null);
  (getAverageMovingPaceMinPerKm as jest.Mock).mockReturnValueOnce(6);
  progress(1);
  progress(2);
  expect(spoken()).toEqual(['1 kilometr. Tempo 6 minut na kilometr.', '2 kilometry.']);
});

it('compares splits for Pro only', () => {
  (getSplitPaceMinPerKm as jest.Mock).mockImplementation((_id, from) => (from === 1 ? 5 : 5.5));
  const settings = {
    ...DEFAULT_AUDIO_COACH_SETTINGS,
    enabled: true,
    language: 'pl' as const,
    style: 'neutral' as const,
    announceSplitDelta: true,
  };
  progress(1, { settings, tier: 'pro' });
  progress(2, { settings, tier: 'pro' });
  progress(3, { settings, tier: 'plus' });
  expect(spoken()[0]).not.toMatch(/szybciej|wolniej/); // nothing before the first split
  expect(spoken()[1]).toContain('30 sekund szybciej');
  expect(spoken()[2]).not.toMatch(/szybciej|wolniej/);
});

describe('milestones', () => {
  it('announces one from the unachieved list once, where it is passed', async () => {
    await announcer.setCoachMilestones([21.097, 30]);
    progress(20.9);
    progress(21.098);
    progress(21.2);
    expect(spoken().filter((t) => t.includes('Gratulacje'))).toEqual([
      'Gratulacje! To twój pierwszy półmaraton!',
    ]);
  });

  it('is silent for a distance already achieved before', () => {
    progress(5);
    expect(spoken()).toHaveLength(1);
    expect(spoken()[0]).not.toContain('Gratulacje');
  });

  it('remembers across contexts what was announced', async () => {
    await announcer.setCoachMilestones([5, 10]);
    progress(5);
    await announcer.hydrateCoachProgress();
    progress(5.5);
    expect(spoken().filter((t) => t.includes('Gratulacje'))).toHaveLength(1);
  });

  it('does not carry over into the next activity', async () => {
    await announcer.setCoachMilestones([5]);
    await announcer.resetCoachProgress();
    progress(5);
    expect(spoken().filter((t) => t.includes('Gratulacje'))).toHaveLength(0);
  });
});
