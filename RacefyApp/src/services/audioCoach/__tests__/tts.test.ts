import { enqueueAudioTask, speakText } from '../tts';
import { api } from '../../api';
import { speakDucked } from '../audioSession';
import { playBase64Mp3 } from '../../audio/playBase64Mp3';
import { DEFAULT_AUDIO_COACH_SETTINGS } from '../../../types/audioCoach';

// Timers are faked and never advanced: that is what JS sees on Android with the
// screen locked. Every announcement below has to get through without one.

jest.mock('../../logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('expo-speech', () => ({ stop: jest.fn() }));
jest.mock('../../api', () => ({
  // `request` never settles, as fetch does behind a locked screen.
  api: { request: jest.fn(() => new Promise(() => {})), requestWithoutTimers: jest.fn() },
}));
jest.mock('../audioSession', () => ({
  ensureAudioMode: jest.fn().mockResolvedValue(undefined),
  speakDucked: jest.fn().mockResolvedValue(undefined),
  withAudioFocus: (fn: () => Promise<unknown>) => fn(),
}));
jest.mock('../../audio/playBase64Mp3', () => ({ playBase64Mp3: jest.fn() }));

const synth = (api as unknown as { requestWithoutTimers: jest.Mock }).requestWithoutTimers;
const mp3 = playBase64Mp3 as jest.Mock;
const systemVoice = speakDucked as jest.Mock;
const spoken = () => systemVoice.mock.calls.map(([text]) => text);

const settings = {
  ...DEFAULT_AUDIO_COACH_SETTINGS,
  enabled: true,
  language: 'pl' as const,
  useAiVoice: true,
};
const say = (text: string) => speakText(text, settings, 'plus', true);
const settle = async () => {
  for (let i = 0; i < 30; i++) await Promise.resolve();
};

describe('announcements with the screen locked', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: 1_000_000 });
    jest.clearAllMocks();
    synth.mockResolvedValue({ audio_base64: 'QUJD' });
    mp3.mockResolvedValue(undefined);
  });
  afterEach(() => jest.useRealTimers());

  it('plays the AI voice', async () => {
    say('Kilometr 1');
    await settle();

    expect(synth).toHaveBeenCalledWith(
      '/audio-coach/synthesize',
      expect.objectContaining({ method: 'POST', timeoutMs: 8000 }),
    );
    expect(mp3).toHaveBeenCalledWith('QUJD', expect.any(String));
    expect(systemVoice).not.toHaveBeenCalled();
  });

  it('asks for the chosen voice, the language and the speech rate', async () => {
    speakText(
      'Kilometr 1',
      { ...settings, aiVoice: 'echo', speechRate: 0.7999999999999999 },
      'plus',
      true,
    );
    await settle();

    expect(synth).toHaveBeenCalledWith(
      '/audio-coach/synthesize',
      expect.objectContaining({
        body: { text: 'Kilometr 1', voice: 'echo', language: 'pl-PL', speech_rate: 0.8 },
      }),
    );
  });

  it('keeps the speech rate inside what the server accepts', async () => {
    speakText('Kilometr 1', { ...settings, speechRate: 5 }, 'plus', true);
    speakText('Kilometr 2', { ...settings, speechRate: Number.NaN }, 'plus', true);
    await settle();

    expect(synth.mock.calls.map(([, options]) => options.body.speech_rate)).toEqual([2, 1]);
  });

  it('falls back to the system voice when synthesis fails, and goes on to the next one', async () => {
    synth.mockRejectedValueOnce(new Error('Request timeout'));
    say('Kilometr 1');
    say('Kilometr 2');
    await settle();

    expect(spoken()).toEqual(['Kilometr 1']);
    expect(mp3).toHaveBeenCalledTimes(1);
  });

  it('falls back to the system voice when the clip does not play', async () => {
    mp3.mockRejectedValueOnce(new Error('Audio focus could not be acquired'));
    say('Kilometr 1');
    await settle();

    expect(spoken()).toEqual(['Kilometr 1']);
  });

  it('gives up on a task that hangs, so later announcements are heard', async () => {
    let finishStuck = () => {};
    enqueueAudioTask(() => new Promise<void>((resolve) => (finishStuck = resolve)));
    await settle();

    jest.setSystemTime(1_000_000 + 91_000);
    let finishSecond = () => {};
    const second = jest.fn(() => new Promise<void>((resolve) => (finishSecond = resolve)));
    const third = jest.fn().mockResolvedValue(undefined);
    enqueueAudioTask(second);
    enqueueAudioTask(third);
    await settle();
    expect(second).toHaveBeenCalledTimes(1);

    // The abandoned task ending late must not start the third one over the second.
    finishStuck();
    await settle();
    expect(third).not.toHaveBeenCalled();

    finishSecond();
    await settle();
    expect(third).toHaveBeenCalledTimes(1);
  });

  it('drops an announcement that waited too long, but not an athlete-facing audio task', async () => {
    let finish = () => {};
    enqueueAudioTask(() => new Promise<void>((resolve) => (finish = resolve)));
    const cheer = jest.fn().mockResolvedValue(undefined);
    say('Kilometr 1');
    enqueueAudioTask(cheer);

    jest.setSystemTime(1_000_000 + 61_000);
    finish();
    await settle();

    expect(synth).not.toHaveBeenCalled();
    expect(spoken()).toEqual([]);
    expect(cheer).toHaveBeenCalledTimes(1);
  });
});
