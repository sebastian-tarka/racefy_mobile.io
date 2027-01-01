import { act, renderHook, waitFor } from '@testing-library/react-native';
import { api } from '../../services/api';
import { cancelRestEndNotification } from '../../services/strength/restTimerNotification';
import { useWorkoutSession } from '../useWorkoutSession';

jest.mock('../../i18n', () => ({ __esModule: true, default: { t: (k: string) => k } }));
jest.mock('../../services/logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('../../services/refreshEvents', () => ({ emitRefresh: jest.fn() }));
jest.mock('../../services/strength/restTimerNotification', () => ({
  cancelRestEndNotification: jest.fn(async () => {}),
}));
jest.mock('../../services/strength/strengthOutbox', () => ({
  STRENGTH_OUTBOX_EVENT: 'strength-outbox',
  strengthOutbox: {
    flush: jest.fn(async () => {}),
    enqueue: jest.fn(),
    hasPending: () => false,
    hasPendingComplete: () => false,
    pendingOps: () => [],
    readSnapshot: () => null,
    saveSnapshot: jest.fn(),
    clearSnapshot: jest.fn(),
  },
}));
jest.mock('../../services/api', () => ({
  api: {
    getWorkoutSession: jest.fn(),
    skipWorkoutSession: jest.fn(),
    deleteWorkoutSession: jest.fn(async () => {}),
  },
}));

const session = { id: 4, status: 'in_progress', exercises: [], started_at: null, stats: null };

// The screen may have been left and reopened: it then knows of no running
// rest, while the notification for it is still waiting.
it.each(['complete', 'skip', 'discard'] as const)(
  '%s cancels the rest notification even when no rest is known here',
  async (action) => {
    jest.clearAllMocks();
    (api.getWorkoutSession as jest.Mock).mockResolvedValue(session);
    (api.skipWorkoutSession as jest.Mock).mockResolvedValue({ ...session, status: 'skipped' });
    const { result, unmount } = renderHook(() => useWorkoutSession(4, jest.fn()));
    await waitFor(() => expect(result.current.session).not.toBeNull());
    expect(cancelRestEndNotification).not.toHaveBeenCalled();
    await act(async () => void (await result.current[action]({} as never)));
    expect(cancelRestEndNotification).toHaveBeenCalledTimes(1);
    unmount();
  },
);
