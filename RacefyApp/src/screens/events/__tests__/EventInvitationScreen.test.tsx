import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { EventInvitationScreen } from '../EventInvitationScreen';
import { api } from '../../../services/api';
import type { EventInvitation } from '../../../types/api';

const theme = () => ({ colors: new Proxy({}, { get: () => '#000' }), isDark: false });
jest.mock('../../../hooks/useTheme', () => ({ useTheme: theme }));
jest.mock('../../../hooks/useHaptics', () => ({ triggerHaptic: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@react-navigation/native', () => {
  const { useEffect } = jest.requireActual('react');
  return { useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) };
});
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../../../services/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));
jest.mock('../../../services/api', () => ({
  api: {
    getEventInvitation: jest.fn(),
    acceptEventInvitation: jest.fn(),
    declineEventInvitation: jest.fn(),
  },
}));
jest.mock('../../../utils/dateFormat', () => ({ formatDate: (date: string) => date }));
jest.mock('../../../components', () => {
  const RN = jest.requireActual('react-native');
  return {
    Button: jest.requireActual('../../../components/ui/Button').Button,
    Card: ({ children }: { children: React.ReactNode }) => <RN.View>{children}</RN.View>,
    ErrorState: jest.requireActual('../../../components/ui/ErrorState').ErrorState,
    Loading: () => null,
    ScreenContainer: ({ children }: { children: React.ReactNode }) => <RN.View>{children}</RN.View>,
    ScreenHeader: () => null,
  };
});

const mocked = api as jest.Mocked<typeof api>;
const navigation = { goBack: jest.fn(), replace: jest.fn(), navigate: jest.fn() };

const invitation = (overrides: Partial<EventInvitation> = {}): EventInvitation => ({
  id: 4,
  kind: 'needs_approval',
  status: 'pending',
  event: {
    id: 9,
    title: 'Night Run',
    cover_image_url: null,
    starts_at: '2027-01-10T18:00:00Z',
    ends_at: null,
    sport_type: { id: 1, name: 'Running', slug: 'running' },
    organizer: { id: 2, name: 'Ala', username: 'ala', avatar: null },
  },
  ...overrides,
});

const open = () =>
  render(
    <EventInvitationScreen
      navigation={navigation as never}
      route={{ key: 'k', name: 'EventInvitation', params: { invitationId: 4 } }}
    />,
  );

const apiError = (status: number, message: string) => Object.assign(new Error(message), { status });

describe('EventInvitationScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  it('shows the preview and asks the organiser to join', async () => {
    mocked.getEventInvitation.mockResolvedValue(invitation());
    mocked.acceptEventInvitation.mockResolvedValue(invitation({ status: 'requested' }));
    open();

    expect(await screen.findByText('Night Run')).toBeTruthy();
    fireEvent.press(screen.getByText('eventInvitation.askToJoin'));

    expect(await screen.findByText('eventInvitation.status.requested')).toBeTruthy();
    expect(mocked.acceptEventInvitation).toHaveBeenCalledWith(4);
    // The event is still hidden from the invitee at this point: opening it would 404.
    expect(screen.queryByText('eventInvitation.openEvent')).toBeNull();
    expect(screen.queryByText('common.decline')).toBeNull();
  });

  it('declines', async () => {
    mocked.getEventInvitation.mockResolvedValue(invitation());
    mocked.declineEventInvitation.mockResolvedValue(undefined);
    open();

    fireEvent.press(await screen.findByText('common.decline'));

    expect(await screen.findByText('eventInvitation.status.declined')).toBeTruthy();
    expect(mocked.declineEventInvitation).toHaveBeenCalledWith(4);
    expect(screen.queryByText('eventInvitation.askToJoin')).toBeNull();
  });

  it('refreshes when the invitation changed elsewhere', async () => {
    mocked.getEventInvitation
      .mockResolvedValueOnce(invitation())
      .mockResolvedValue(invitation({ status: 'expired' }));
    mocked.acceptEventInvitation.mockRejectedValue(apiError(422, 'Invitation closed'));
    open();

    fireEvent.press(await screen.findByText('eventInvitation.askToJoin'));

    expect(await screen.findByText('eventInvitation.status.expired')).toBeTruthy();
    expect(Alert.alert).toHaveBeenCalledWith('common.error', 'Invitation closed');
  });

  it.each(['approved', 'accepted'] as const)(
    'lets an %s invitee open the event',
    async (status) => {
      mocked.getEventInvitation.mockResolvedValue(invitation({ status }));
      open();

      fireEvent.press(await screen.findByText('eventInvitation.openEvent'));

      expect(navigation.navigate).toHaveBeenCalledWith('EventDetail', { eventId: 9 });
    },
  );

  it('sends a direct invitation straight to the event', async () => {
    mocked.getEventInvitation.mockResolvedValue(invitation({ kind: 'direct' }));
    open();

    await waitFor(() =>
      expect(navigation.replace).toHaveBeenCalledWith('EventDetail', { eventId: 9 }),
    );
  });

  it('says the invitation is unavailable when the API refuses it', async () => {
    mocked.getEventInvitation.mockRejectedValue(apiError(403, 'Forbidden'));
    open();

    expect(await screen.findByText('eventInvitation.unavailable')).toBeTruthy();
    expect(screen.queryByText('common.tryAgain')).toBeNull();
  });

  it('offers a retry when the request fails', async () => {
    mocked.getEventInvitation
      .mockRejectedValueOnce(new Error('Network request failed'))
      .mockResolvedValue(invitation());
    open();

    fireEvent.press(await screen.findByText('common.tryAgain'));

    expect(await screen.findByText('Night Run')).toBeTruthy();
  });
});
