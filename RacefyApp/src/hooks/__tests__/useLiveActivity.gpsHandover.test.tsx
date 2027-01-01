/**
 * Android keeps the background GPS task running next to the foreground watcher.
 * Both get the same fixes here, as on a phone, and share one real SQLite log:
 * it must end up with every fix once and a distance that only grows.
 */
import React from 'react';
import { act, cleanup, renderHook } from '@testing-library/react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { AppState, Platform } from 'react-native';
import * as trackingDb from '../../services/trackingDb';
import { LiveActivityProvider, useLiveActivityContext } from '../useLiveActivity';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { addEventListener: () => () => {} },
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeffff0000' }));
jest.mock('expo-task-manager', () => ({ defineTask: jest.fn() }));
jest.mock('expo-location', () => ({
  Accuracy: {},
  ActivityType: {},
  watchPositionAsync: jest.fn(),
  hasStartedLocationUpdatesAsync: jest.fn(async () => true),
  startLocationUpdatesAsync: jest.fn(async () => {}),
  stopLocationUpdatesAsync: jest.fn(async () => {}),
  getForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted', granted: true })),
  getBackgroundPermissionsAsync: jest.fn(async () => ({ status: 'granted', granted: true })),
  requestBackgroundPermissionsAsync: jest.fn(async () => ({ status: 'granted', granted: true })),
}));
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
jest.mock('../../i18n', () => ({ __esModule: true, default: { t: (k: string) => k } }));
jest.mock('../../services/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    gps: jest.fn(),
    activity: jest.fn(),
  },
}));
jest.mock('../../services/audioCoach/tts', () => ({ speakText: jest.fn() }));
jest.mock('../../services/workout/background', () => ({ evaluateWorkoutInBackground: jest.fn() }));
jest.mock('../../services/pointsUploader', () => ({
  drainPoints: jest.fn(async () => ({})),
  resetUploaderBackoff: jest.fn(),
  toGpsPoints: jest.fn(() => []),
}));
jest.mock('../../services/finishSync', () => ({
  FINISH_QUEUE_CHANGED_EVENT: 'x',
  emitFinishSyncEvent: jest.fn(),
  syncPendingFinishes: jest.fn(async () => ({})),
}));
jest.mock('../../services/finishSyncBackgroundTask', () => ({
  ensureFinishSyncTaskRegistered: jest.fn(async () => {}),
  storedAuthUserId: jest.fn(async () => 1),
}));
jest.mock('../../utils/locationCapture', () => ({
  captureActivityLocation: jest.fn(async () => null),
}));
jest.mock('../useFinishSyncRunner', () => ({
  useFinishSyncRunner: jest.fn(),
  suppressDeliveredNotification: jest.fn(),
}));
jest.mock('../useStrengthOutboxRunner', () => ({ useStrengthOutboxRunner: jest.fn() }));
jest.mock('../useAuth', () => ({ useAuth: () => ({ isAuthenticated: true, user: { id: 1 } }) }));
jest.mock('../useSportTypes', () => {
  const { DEFAULT_GPS_PROFILE } = jest.requireActual('../../config/gpsProfiles');
  return {
    useSportTypes: () => ({
      sportTypes: [{ id: 1, slug: 'running' }],
      getGpsProfileForSport: () => ({ ...DEFAULT_GPS_PROFILE, enabled: true }),
    }),
  };
});
jest.mock('../../services/api', () => ({
  api: {
    getCurrentActivity: jest.fn(async () => null),
    startActivity: jest.fn(async () => ({
      id: 7,
      status: 'in_progress',
      distance: 0,
      duration: 0,
      elevation_gain: 0,
    })),
  },
}));

const T0 = Date.now();
const SPEED = 3;
const fix = (s: number) => ({
  timestamp: T0 + s * 1000,
  coords: {
    latitude: 52 + (s * SPEED) / 111_195,
    longitude: 21,
    altitude: 100,
    accuracy: 5,
    speed: SPEED,
  },
});
const task = (TaskManager.defineTask as jest.Mock).mock.calls[0][1] as (
  e: unknown,
) => Promise<void>;
const realOS = Platform.OS;

let watcher: ((l: unknown) => void) | null;
let onAppState: (s: string) => Promise<void>;

beforeEach(() => {
  Platform.OS = 'android';
  AppState.currentState = 'active';
  watcher = null;
  (Location.watchPositionAsync as jest.Mock).mockImplementation(async (_o, cb) => {
    watcher = cb;
    return { remove: () => (watcher = null) };
  });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_e, cb: any) => {
    onAppState = cb;
    return { remove: jest.fn() } as any;
  });
});
afterEach(() => {
  cleanup(); // also after a failure: the hook's intervals would keep Jest alive
  Platform.OS = realOS;
});

/** Seconds from..to, each fix going to whoever listens, the task first or last. */
async function run(from: number, to: number) {
  for (let s = from; s <= to; s += 2) {
    const both = [
      () => task({ data: { locations: [fix(s)] }, error: null }),
      async () => watcher?.(fix(s)),
    ];
    if (s % 4 === 0) both.reverse();
    for (const deliver of both) await act(deliver);
  }
}

it('logs every fix once, with a growing distance, across two trips to the background', async () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <LiveActivityProvider>{children}</LiveActivityProvider>
  );
  const { result } = renderHook(() => useLiveActivityContext(), { wrapper });
  await act(async () => void (await result.current.startTracking(1, 'Run')));
  expect(watcher).not.toBeNull();

  await run(0, 60);
  await act(() => onAppState('background'));
  await run(62, 120);
  await act(() => onAppState('active'));
  await run(122, 180);
  await act(() => onAppState('background'));
  await run(182, 240);
  await act(() => onAppState('active'));
  await run(242, 300);

  const log = trackingDb.getAllPoints('aaaaaaaa-bbbb-4ccc-8ddd-eeeeffff0000');
  const times = log.map((p) => p.ts);
  expect(new Set(times).size).toBe(times.length);
  expect([...times].sort()).toEqual(times);
  const cum = log.map((p) => p.cumDist!);
  expect([...cum].sort((a, b) => a - b)).toEqual(cum);
  expect(new Set(log.map((p) => p.source))).toEqual(new Set(['fg', 'bg']));
  // 900 m, give or take the hops skipped as drift on each return.
  expect(cum[cum.length - 1]).toBeGreaterThan(850);
  expect(cum[cum.length - 1]).toBeLessThan(915);
  expect(result.current.currentStats.distance).toBeCloseTo(cum[cum.length - 1], 3);
});
