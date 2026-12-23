import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { RaceDetailScreen } from '../RaceDetailScreen';
import { api } from '../../../services/api';
import { openExternalUrl } from '../../../utils/externalLinks';
import type { Race, RaceEdition } from '../../../types/api';

const theme = () => ({ colors: new Proxy({}, { get: () => '#000' }), isDark: false });
jest.mock('../../../hooks/useTheme', () => ({ useTheme: theme }));
jest.mock('../../../hooks/useHaptics', () => ({ triggerHaptic: jest.fn() }));
jest.mock('../../../hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
jest.mock('../../../hooks/useUnits', () => ({
  useUnits: () => ({ formatDistanceShort: (m: number) => `${m} m` }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../../../services/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));
jest.mock('../../../services/api', () => ({
  api: { getRace: jest.fn(), setRaceInterest: jest.fn(), removeRaceInterest: jest.fn() },
}));
jest.mock('../../../utils/externalLinks', () => ({ openExternalUrl: jest.fn() }));
jest.mock('../../../utils/dateFormat', () => ({ formatIntlDate: (date: string) => date }));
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

const edition = (overrides: Partial<RaceEdition> = {}): RaceEdition => ({
  id: 1,
  starts_at: '2099-05-01T08:00:00+02:00',
  timezone: 'Europe/Warsaw',
  status: 'scheduled',
  registration_go_url: 'https://racefy.io/api/races/editions/1/go?target=registration',
  website_go_url: 'https://racefy.io/api/races/editions/1/go?target=website',
  distances: [{ id: 7, name: 'Half marathon', distance_m: 21097, elevation_gain_m: 120 }],
  viewer: null,
  ...overrides,
});

const race = (editions: RaceEdition[] = [edition()]): Race => ({
  id: 3,
  slug: 'bieg-nocny',
  name: 'Night Run',
  city: 'Kraków',
  country_code: 'PL',
  sport_type: { id: 1, name: 'Running', slug: 'running' },
  editions,
});

const open = (editionId?: number) =>
  render(
    <RaceDetailScreen
      navigation={{ goBack: jest.fn() } as never}
      route={{ key: 'k', name: 'RaceDetail', params: { slug: 'bieg-nocny', editionId } }}
    />,
  );

describe('RaceDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  it('shows the upcoming edition and opens the sign-up page', async () => {
    mocked.getRace.mockResolvedValue(race());
    open();

    expect(await screen.findByText('Night Run')).toBeTruthy();
    expect(screen.getByText('Half marathon')).toBeTruthy();
    fireEvent.press(screen.getByText('race.register'));

    expect(openExternalUrl).toHaveBeenCalledWith(
      'https://racefy.io/api/races/editions/1/go?target=registration',
    );
  });

  it('marks and unmarks interest', async () => {
    mocked.getRace.mockResolvedValue(race());
    mocked.setRaceInterest.mockResolvedValue(undefined);
    mocked.removeRaceInterest.mockResolvedValue(undefined);
    open();

    fireEvent.press(await screen.findByText('race.interested'));
    expect(await screen.findByText('race.notInterested')).toBeTruthy();
    expect(mocked.setRaceInterest).toHaveBeenCalledWith(1, 'interested');

    fireEvent.press(screen.getByText('race.notInterested'));
    expect(await screen.findByText('race.interested')).toBeTruthy();
    expect(mocked.removeRaceInterest).toHaveBeenCalledWith(1);
  });

  it('does not downgrade someone who is already registered', async () => {
    mocked.getRace.mockResolvedValue(
      race([edition({ viewer: { status: 'registered', race_distance_id: 7 } })]),
    );
    open();

    expect(await screen.findByText('race.youAreRegistered')).toBeTruthy();
    expect(screen.queryByText('race.interested')).toBeNull();
  });

  it('says a cancelled edition is cancelled and offers no sign-up', async () => {
    mocked.getRace.mockResolvedValue(race([edition({ status: 'cancelled' })]));
    open();

    expect(await screen.findByText('race.cancelled')).toBeTruthy();
    expect(screen.queryByText('race.register')).toBeNull();
    expect(screen.queryByText('race.interested')).toBeNull();
  });

  it('shows the edition the notification was about', async () => {
    mocked.getRace.mockResolvedValue(
      race([
        edition(),
        edition({ id: 2, starts_at: '2100-05-01T08:00:00+02:00', status: 'cancelled' }),
      ]),
    );
    open(2);

    expect(await screen.findByText('race.cancelled')).toBeTruthy();
  });

  it('offers a retry when the request fails', async () => {
    mocked.getRace.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(race());
    open();

    fireEvent.press(await screen.findByText('common.tryAgain'));

    expect(await screen.findByText('Night Run')).toBeTruthy();
  });
});
