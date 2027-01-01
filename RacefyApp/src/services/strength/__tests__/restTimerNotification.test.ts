import * as Notifications from 'expo-notifications';
import {
  cancelRestEndNotification,
  isSilencedRestEnd,
  scheduleRestEndNotification,
  setRestScreenMounted,
} from '../restTimerNotification';

jest.mock('../../logger', () => ({ logger: { warn: jest.fn() } }));
// Keeps what the system would keep: one entry per identifier, each call async.
const mockPending = new Map<string, { date: number; data: unknown }>();
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationChannelAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async (r: any) => {
    await new Promise((resolve) => setImmediate(resolve));
    const id = r.identifier ?? `random-${Math.random()}`;
    mockPending.set(id, { date: r.trigger.date, data: r.content.data });
    return id;
  }),
  cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
    mockPending.delete(id);
  }),
}));

const content = { title: 'Rest over', body: 'Next: squat' };

beforeEach(async () => {
  await cancelRestEndNotification();
  mockPending.clear();
  jest.clearAllMocks();
});

it('two quick changes leave one notification, with the last time', async () => {
  const end = Date.now() + 60_000;
  await Promise.all([
    scheduleRestEndNotification(end, content),
    scheduleRestEndNotification(end + 30_000, content),
    scheduleRestEndNotification(end + 60_000, content),
  ]);
  expect([...mockPending.values()].map((p) => p.date)).toEqual([end + 60_000]);
});

it('a cancel straight after scheduling wins', async () => {
  void scheduleRestEndNotification(Date.now() + 60_000, content);
  await cancelRestEndNotification();
  expect(mockPending.size).toBe(0);
});

it('cancels what an earlier run of the app scheduled', async () => {
  mockPending.set('strength-rest-end', { date: 1, data: null });
  await cancelRestEndNotification();
  expect(mockPending.size).toBe(0);
});

it('schedules nothing for a rest already over', async () => {
  await scheduleRestEndNotification(Date.now() - 1, content);
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('is silenced only while the session screen is there to give the cue', () => {
  const restEnd = { type: 'rest_end' };
  expect(isSilencedRestEnd(restEnd)).toBe(false);
  setRestScreenMounted(true);
  expect(isSilencedRestEnd(restEnd)).toBe(true);
  expect(isSilencedRestEnd({ type: 'comment' })).toBe(false);
  expect(isSilencedRestEnd(undefined)).toBe(false);
  setRestScreenMounted(false);
  expect(isSilencedRestEnd(restEnd)).toBe(false);
});
