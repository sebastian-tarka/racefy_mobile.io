import { plannedSessionSetup } from '../plannedSession';

const sports = [
  { id: 1, slug: 'running', gps_profile: { enabled: true } },
  { id: 2, slug: 'cycling', gps_profile: { enabled: true } },
  { id: 4, slug: 'swimming', gps_profile: { enabled: false } },
] as any[];

const session = (over: object) =>
  ({
    sport_type_id: 1,
    sport_slug: 'running',
    target_distance_meters: 5000,
    target_duration_minutes: 30,
    ...over,
  }) as any;

describe('plannedSessionSetup', () => {
  it('takes the sport of the session and prefers its distance', () => {
    const setup = plannedSessionSetup(session({}), sports);

    expect(setup?.sport.id).toBe(1);
    expect(setup?.plan).toMatchObject({
      mode: 'goal',
      source: 'training_plan',
      sportTypeId: 1,
      goal: { type: 'distance', meters: 5000 },
    });
  });

  it('uses the duration when there is no distance, or the sport records no GPS', () => {
    const time = { type: 'time', seconds: 1800 };

    expect(
      plannedSessionSetup(session({ target_distance_meters: null }), sports)?.plan?.goal,
    ).toEqual(time);
    expect(
      plannedSessionSetup(session({ sport_type_id: 4, sport_slug: 'swimming' }), sports)?.plan
        ?.goal,
    ).toEqual(time);
  });

  it('falls back to the slug, and sets no goal without a target', () => {
    const setup = plannedSessionSetup(
      session({
        sport_type_id: null,
        sport_slug: 'cycling',
        target_distance_meters: null,
        target_duration_minutes: null,
      }),
      sports,
    );

    expect(setup?.sport.id).toBe(2);
    expect(setup?.plan).toBeNull();
  });

  it('changes nothing when the sport cannot be told or the session is gone', () => {
    expect(
      plannedSessionSetup(session({ sport_type_id: null, sport_slug: null }), sports),
    ).toBeNull();
    expect(plannedSessionSetup(undefined, sports)).toBeNull();
  });
});
