import { isRouteMapPending } from '../routeMap';
import type { StrengthSessionSummary } from '../../types/api';

const now = Date.parse('2026-12-21T12:00:00Z');
const base = { has_gps_track: true, ended_at: '2026-12-21T11:50:00Z' };

describe('isRouteMapPending', () => {
  it('is pending for a fresh GPS activity without any route image', () => {
    expect(isRouteMapPending(base, now)).toBe(true);
  });

  it.each(['route_map_url', 'route_preview_url', 'route_svg'])('stops once %s arrives', (field) => {
    expect(isRouteMapPending({ ...base, [field]: 'x' }, now)).toBe(false);
    expect(isRouteMapPending({ ...base, gps_track: { [field]: 'x' } }, now)).toBe(false);
  });

  it('ignores activities without a GPS track', () => {
    expect(isRouteMapPending({ ...base, has_gps_track: false }, now)).toBe(false);
  });

  it('ignores strength sessions', () => {
    const strength_session = { exercises: [{}] } as unknown as StrengthSessionSummary;
    expect(isRouteMapPending({ ...base, strength_session }, now)).toBe(false);
  });

  it('gives up after an hour', () => {
    expect(isRouteMapPending({ ...base, ended_at: '2026-12-21T10:59:00Z' }, now)).toBe(false);
  });

  it('counts from the upload of a recording synced late', () => {
    const late = { ...base, ended_at: '2026-12-21T06:00:00Z', created_at: '2026-12-21T11:55:00Z' };
    expect(isRouteMapPending(late, now)).toBe(true);
  });

  it('is not pending without any timestamp', () => {
    expect(isRouteMapPending({ has_gps_track: true }, now)).toBe(false);
  });
});
