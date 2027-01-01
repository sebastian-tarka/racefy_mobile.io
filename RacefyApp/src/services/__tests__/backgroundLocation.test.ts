/**
 * The background GPS task against a real in-memory SQLite: what it may write
 * and say while the foreground watcher is recording, and after it lets go.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as TaskManager from 'expo-task-manager';
import { resetCoachProgress } from '../audioCoach/announcer';
import { speakText } from '../audioCoach/tts';
import {
  getLastBackgroundPosition,
  setActiveActivityId,
  setForegroundRecording,
} from '../backgroundLocation';
import * as trackingDb from '../trackingDb';
import { evaluateWorkoutInBackground } from '../workout/background';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn(), gps: jest.fn() },
}));
jest.mock('expo-task-manager', () => ({ defineTask: jest.fn() }));
jest.mock('expo-location', () => ({}));
jest.mock('../audioCoach/tts', () => ({ speakText: jest.fn() }));
jest.mock('../workout/background', () => ({ evaluateWorkoutInBackground: jest.fn() }));
jest.mock('../pointsUploader', () => ({ drainPoints: jest.fn() }));
jest.mock('expo-sqlite', () => {
  const Database = require('better-sqlite3');
  return {
    openDatabaseSync: () => {
      const db = new Database(':memory:');
      return {
        execSync: (sql: string) => db.exec(sql),
        runSync: (sql: string, params: any[] = []) => db.prepare(sql).run(...params),
        getFirstSync: (sql: string, params: any[] = []) => db.prepare(sql).get(...params) ?? null,
        getAllSync: (sql: string, params: any[] = []) => db.prepare(sql).all(...params),
        withTransactionSync: (fn: () => void) => db.transaction(fn)(),
      };
    },
  };
});

const UUID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeffff0000';
const T0 = 1_700_000_000_000;
const M_PER_DEG = 111_195; // along a meridian, same sphere as haversineDistance
const SPEED = 1000 / 330;

const task = (TaskManager.defineTask as jest.Mock).mock.calls[0][1] as (
  e: unknown,
) => Promise<void>;
/** A fix `s` seconds into a steady northward run. */
const fix = (s: number) => ({
  timestamp: T0 + s * 1000,
  coords: { latitude: 52 + (s * SPEED) / M_PER_DEG, longitude: 21, accuracy: 5, speed: SPEED },
});
const batch = (...seconds: number[]) =>
  task({ data: { locations: seconds.map(fix) }, error: null });
const logFg = (s: number, cumDist = s * SPEED) =>
  trackingDb.insertPoints(
    UUID,
    [
      {
        lat: fix(s).coords.latitude,
        lng: 21,
        ts: new Date(T0 + s * 1000).toISOString(),
        cumDist,
      },
    ],
    'fg',
  );
const rows = () => trackingDb.getAllPoints(UUID);

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  trackingDb.__resetForTests();
  trackingDb.startSession(UUID, 'running');
  trackingDb.bindServerActivity(UUID, 7);
  await setActiveActivityId(7);
  await resetCoachProgress();
  await AsyncStorage.setItem(
    '@racefy:audioCoach:settings',
    JSON.stringify({ enabled: true, language: 'pl', style: 'neutral', intervalKm: 1 }),
  );
  setForegroundRecording(false);
});
afterAll(() => setForegroundRecording(false));

it('writes and says nothing while the foreground records, but keeps its position', async () => {
  setForegroundRecording(true);
  await batch(0, 300, 600);
  expect(rows()).toHaveLength(0);
  expect(speakText).not.toHaveBeenCalled();
  expect(evaluateWorkoutInBackground).not.toHaveBeenCalled();
  expect((await getLastBackgroundPosition())?.timestamp).toBe(T0 + 600_000);
});

it('records on its own when no interface ever started', async () => {
  await batch(0, 10, 20);
  expect(rows()).toHaveLength(3);
  expect(rows()[2].cumDist).toBeCloseTo(20 * SPEED, 0);
});

it('continues the foreground distance without losing or repeating a point', async () => {
  setForegroundRecording(true);
  for (let s = 0; s <= 100; s += 2) logFg(s);
  await batch(...Array.from({ length: 48 }, (_, i) => i * 2)); // its own clock runs a little behind
  setForegroundRecording(false);
  // The last foreground fixes arrive here again, followed by new ones.
  await batch(96, 98, 100, 102, 104);

  const log = rows();
  expect(log.map((p) => p.ts)).toEqual([...new Set(log.map((p) => p.ts))]);
  const cum = log.map((p) => p.cumDist!);
  expect([...cum].sort((a, b) => a - b)).toEqual(cum);
  expect(cum[cum.length - 1]).toBeCloseTo(104 * SPEED, 0);
});

it('counts the hop from the last foreground point even when its own fix is newer', async () => {
  setForegroundRecording(true);
  logFg(0);
  logFg(10);
  await batch(0, 10, 14); // the foreground never got 14
  setForegroundRecording(false);
  await batch(18);
  expect(rows()[2].cumDist).toBeCloseTo(18 * SPEED, 0);
});

it('announces the kilometre with its split once the foreground is gone', async () => {
  for (let s = 0; s <= 320; s += 2) logFg(s);
  await batch(...[322, 324, 326, 328, 330, 332, 334]);
  await batch(336, 338);
  expect((speakText as jest.Mock).mock.calls.map((c) => c[0])).toEqual([
    expect.stringMatching(/^1 kilometr\. Tempo 5 minut (29|30|31) sekund na kilometr\.$/),
  ]);
});
