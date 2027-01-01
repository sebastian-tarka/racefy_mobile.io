import { act, renderHook } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { maybePromptRestSignal } from '../../services/strength/restSignalPrompt';
import {
  cancelRestEndNotification,
  scheduleRestEndNotification,
  setRestScreenMounted,
} from '../../services/strength/restTimerNotification';
import { playCue } from '../../services/workout/cues';
import { useRestSignal } from '../useRestSignal';

jest.mock('react-i18next', () => {
  const t = (key: string) => key;
  return { useTranslation: () => ({ t }) };
});
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(async () => {}),
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('../../services/workout/cues', () => ({ playCue: jest.fn(async () => {}) }));
jest.mock('../../services/strength/restSignalPrompt', () => ({
  maybePromptRestSignal: jest.fn(async () => false),
}));
jest.mock('../../services/strength/restTimerNotification', () => ({
  cancelRestEndNotification: jest.fn(async () => {}),
  scheduleRestEndNotification: jest.fn(async () => {}),
  setRestScreenMounted: jest.fn(),
}));

const finishRest = jest.fn();
const rest = (endsInMs: number) => ({ setId: 1, endsAt: Date.now() + endsInMs, seconds: 90 });
type Props = { rest: ReturnType<typeof rest> | null; restRemaining: number | null };
const mount = (initialProps: Props) =>
  renderHook((p: Props) => useRestSignal({ ...p, nextExerciseName: 'Squat', finishRest }), {
    initialProps,
  });
const flush = () => act(async () => {});

beforeEach(() => jest.clearAllMocks());

it('plays the cue once when the rest ends in front of the athlete', async () => {
  const r = rest(0);
  const h = mount({ rest: r, restRemaining: 1 });
  h.rerender({ rest: r, restRemaining: 0 });
  await flush();
  expect(playCue).toHaveBeenCalledTimes(1);
  expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  expect(finishRest).toHaveBeenCalledWith(90);
});

it('closes a rest that ended 30 s ago without a late cue', async () => {
  const r = rest(-30_000);
  const h = mount({ rest: r, restRemaining: 40 });
  h.rerender({ rest: r, restRemaining: 0 });
  await flush();
  expect(finishRest).toHaveBeenCalledWith(90);
  expect(playCue).not.toHaveBeenCalled();
  expect(Haptics.notificationAsync).not.toHaveBeenCalled();
});

it('leaving the screen keeps the notification, ending the rest cancels it', async () => {
  const r = rest(60_000);
  const left = mount({ rest: r, restRemaining: 60 });
  left.unmount();
  const back = mount({ rest: null, restRemaining: null }); // the session is still loading
  await flush();
  expect(cancelRestEndNotification).not.toHaveBeenCalled();
  back.rerender({ rest: r, restRemaining: 50 });
  back.rerender({ rest: null, restRemaining: null });
  await flush();
  expect(cancelRestEndNotification).toHaveBeenCalledTimes(1);
});

it('schedules on start and again when the rest is extended', async () => {
  const r = rest(60_000);
  const h = mount({ rest: r, restRemaining: 60 });
  h.rerender({ rest: r, restRemaining: 59 });
  h.rerender({ rest: { ...r, endsAt: r.endsAt + 30_000 }, restRemaining: 89 });
  await flush();
  expect((scheduleRestEndNotification as jest.Mock).mock.calls.map((c) => c[0])).toEqual([
    r.endsAt,
    r.endsAt + 30_000,
  ]);
});

it('schedules the running rest again once exact alarms are allowed', async () => {
  (maybePromptRestSignal as jest.Mock).mockResolvedValueOnce(true);
  const r = rest(60_000);
  mount({ rest: r, restRemaining: 60 });
  await flush();
  expect(scheduleRestEndNotification).toHaveBeenCalledTimes(2);
});

it('does not revive a rest skipped while the dialog was open', async () => {
  let answer!: (changed: boolean) => void;
  (maybePromptRestSignal as jest.Mock).mockReturnValueOnce(new Promise((r) => (answer = r)));
  const h = mount({ rest: rest(60_000), restRemaining: 60 });
  h.rerender({ rest: null, restRemaining: null });
  answer(true);
  await flush();
  expect(scheduleRestEndNotification).toHaveBeenCalledTimes(1);
});

it('says when the session screen is there to give the cue', () => {
  const h = mount({ rest: null, restRemaining: null });
  expect(setRestScreenMounted).toHaveBeenLastCalledWith(true);
  h.unmount();
  expect(setRestScreenMounted).toHaveBeenLastCalledWith(false);
});
