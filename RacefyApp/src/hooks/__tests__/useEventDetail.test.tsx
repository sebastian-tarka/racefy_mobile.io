import { Alert } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useEventDetail } from '../useEventDetail';
import { api } from '../../services/api';

jest.mock('react-i18next', () => {
  const t = (key: string) => key;
  return { useTranslation: () => ({ t }) };
});
jest.mock('../../services/api', () => ({
  api: {
    getEvent: jest.fn().mockResolvedValue({ id: 1, status: 'upcoming', participants_count: 0 }),
    getEventParticipants: jest.fn().mockResolvedValue({ data: [] }),
    getEventActivities: jest.fn().mockResolvedValue({ data: [] }),
    getEventLeaderboard: jest.fn().mockResolvedValue([]),
    getEventCommentary: jest.fn().mockResolvedValue({ meta: { total: 0 } }),
    registerForEvent: jest.fn(),
  },
}));

const renderDetail = () =>
  renderHook(() =>
    useEventDetail({
      eventId: 1,
      isAuthenticated: true,
      navigateToAuth: jest.fn(),
      navigateBack: jest.fn(),
    }),
  );

describe('useEventDetail registration', () => {
  let alert: jest.SpyInstance;
  beforeEach(() => {
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });
  afterEach(() => alert.mockRestore());

  it('says nothing on success, the card already shows the new state', async () => {
    (api.registerForEvent as jest.Mock).mockResolvedValue({});
    const { result } = renderDetail();
    await waitFor(() => expect(result.current.event).not.toBeNull());

    await act(() => result.current.handleRegister());

    expect(alert).not.toHaveBeenCalled();
  });

  it("shows the server's reason when registration is refused", async () => {
    (api.registerForEvent as jest.Mock).mockRejectedValue({
      status: 422,
      message: 'Event is full',
    });
    const { result } = renderDetail();
    await waitFor(() => expect(result.current.event).not.toBeNull());

    await act(() => result.current.handleRegister());

    expect(alert).toHaveBeenCalledWith('common.error', 'Event is full');
  });
});
