import { AppState, Platform } from 'react-native';
import { Audio, InterruptionModeIOS } from 'expo-av';
import { ensureAudioMode, setAudioFocusPrefs } from '../audioSession';

jest.mock('../../logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('expo-file-system', () => ({ File: jest.fn(), Paths: { cache: '/cache' } }));
jest.mock('expo-speech', () => ({ speak: jest.fn() }));
jest.mock('expo-av', () => ({
  Audio: { setAudioModeAsync: jest.fn().mockResolvedValue(undefined) },
  InterruptionModeIOS: { MixWithOthers: 0, DoNotMix: 1, DuckOthers: 2 },
  InterruptionModeAndroid: { DoNotMix: 1, DuckOthers: 2 },
}));

const setMode = Audio.setAudioModeAsync as jest.Mock;
const lastIosMode = () => setMode.mock.calls.at(-1)?.[0].interruptionModeIOS;
const setAppState = (state: string) =>
  Object.defineProperty(AppState, 'currentState', { value: state, configurable: true });

describe('"pause other apps" on a locked iPhone', () => {
  const realOs = Platform.OS;
  afterEach(() => {
    Platform.OS = realOs;
    setAppState('active');
  });

  it('ducks in the background, where iOS refuses an exclusive session, and pauses again on return', async () => {
    Platform.OS = 'ios';
    setAppState('active');
    await setAudioFocusPrefs({ mode: 'pause' });
    expect(lastIosMode()).toBe(InterruptionModeIOS.DoNotMix);

    setAppState('background');
    await ensureAudioMode();
    expect(lastIosMode()).toBe(InterruptionModeIOS.DuckOthers);

    setAppState('active');
    await ensureAudioMode();
    expect(lastIosMode()).toBe(InterruptionModeIOS.DoNotMix);
  });
});
