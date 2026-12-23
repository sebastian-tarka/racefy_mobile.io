import React from 'react';
import { FlatList } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { NotificationsScreen } from '../NotificationsScreen';
import { api } from '../../../services/api';

jest.mock('react-i18next', () => {
  const t = (key: string, options?: { count?: number }) =>
    options?.count === undefined ? key : `${key}:${options.count}`;
  return { useTranslation: () => ({ t }) };
});
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../../../hooks/useTheme', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('../../../hooks/useNotifications', () => {
  const value = { refresh: jest.fn(), markAsRead: jest.fn() };
  return { useNotifications: () => value };
});
jest.mock('../../../services/api', () => ({ api: { getNotifications: jest.fn() } }));
jest.mock('../../../services/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), nav: jest.fn() },
}));
jest.mock('../../../components', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    NotificationItem: ({ notification }: { notification: { id: string } }) => (
      <Text>item {notification.id}</Text>
    ),
    ScreenHeader: () => null,
    EmptyState: () => null,
    ScreenContainer: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

const getNotifications = api.getNotifications as jest.Mock;

describe('NotificationsScreen', () => {
  it('does not load the first page twice and counts unread as the server does', async () => {
    let answer: (value: unknown) => void = () => {};
    getNotifications.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    render(<NotificationsScreen navigation={{} as never} route={{} as never} />);

    // The list reports its end while it is still empty, before the first response.
    act(() => screen.UNSAFE_getByType(FlatList).props.onEndReached());
    await act(async () =>
      answer({
        data: [{ id: 'a', read_at: null }],
        meta: { current_page: 1, last_page: 3, total: 48, unread_count: 18 },
      }),
    );

    expect(getNotifications).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText('item a')).toHaveLength(1);
    expect(screen.getByText('notifications.unreadCount:18')).toBeTruthy();
  });
});
